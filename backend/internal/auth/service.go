package auth

import (
	"context"
	"crypto/hmac"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"

	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/mail"
	"loopi/backend/internal/users"
)

// Config sets the auth rules. DefaultConfig holds the values from the
// security checklist in tech-stack.md.
type Config struct {
	Secret          []byte
	AccessTTL       time.Duration
	RefreshTTL      time.Duration
	CodeTTL         time.Duration
	ResendAfter     time.Duration
	MaxCodesPerHour int
	MaxAttempts     int
}

// DefaultConfig returns the standard rules with the given secret.
func DefaultConfig(secret []byte) Config {
	return Config{
		Secret:          secret,
		AccessTTL:       15 * time.Minute,
		RefreshTTL:      30 * 24 * time.Hour,
		CodeTTL:         10 * time.Minute,
		ResendAfter:     60 * time.Second,
		MaxCodesPerHour: 5,
		MaxAttempts:     5,
	}
}

// codeRetention is how long used and expired codes are kept.
const codeRetention = 24 * time.Hour

// Users is what auth needs from the users module.
type Users interface {
	Get(ctx context.Context, id uuid.UUID) (users.User, error)
	FindOrCreateByEmail(ctx context.Context, email string, displayName *string, locale string) (users.User, bool, error)
	CreateWithoutEmail(ctx context.Context, displayName *string, locale string) (users.User, error)
}

// Session is what a successful sign-in or refresh returns.
type Session struct {
	AccessToken      string
	AccessExpiresAt  time.Time
	RefreshToken     string
	RefreshExpiresAt time.Time
	User             users.User
	IsNewUser        bool
}

// CodeSent tells the app when it may ask again and how long the code lasts.
type CodeSent struct {
	ResendAfter time.Duration
	ExpiresIn   time.Duration
}

// Service is the auth module's entry point.
type Service struct {
	cfg       Config
	store     Store
	users     Users
	mailer    mail.Sender
	clock     clock.Clock
	providers map[string]IDTokenVerifier

	accessKey []byte
	codeKey   []byte
}

// NewService returns an auth service. providers maps "google" and "apple" to
// their verifiers; a missing entry means that provider is off.
func NewService(cfg Config, store Store, u Users, mailer mail.Sender, c clock.Clock, providers map[string]IDTokenVerifier) (*Service, error) {
	if len(cfg.Secret) == 0 {
		return nil, errEmptySecret
	}
	return &Service{
		cfg:       cfg,
		store:     store,
		users:     u,
		mailer:    mailer,
		clock:     c,
		providers: providers,
		accessKey: deriveKey(cfg.Secret, "access-token"),
		codeKey:   deriveKey(cfg.Secret, "sign-in-code"),
	}, nil
}

// ProviderEnabled reports whether Google or Apple sign-in is configured.
func (s *Service) ProviderEnabled(provider string) bool {
	return s.providers[provider] != nil
}

// RequestCode emails a sign-in code. It behaves the same for known and
// unknown emails.
func (s *Service) RequestCode(ctx context.Context, rawEmail, locale string) (CodeSent, error) {
	email, err := NormaliseEmail(rawEmail)
	if err != nil {
		return CodeSent{}, err
	}
	now := s.clock.Now()

	latest, err := s.store.LatestCode(ctx, email)
	switch {
	case err == nil:
		if wait := latest.CreatedAt.Add(s.cfg.ResendAfter).Sub(now); wait > 0 {
			return CodeSent{}, &RateLimitError{RetryAfter: wait}
		}
	case !errors.Is(err, ErrNotFound):
		return CodeSent{}, err
	}

	sent, firstSentAt, err := s.store.CodeWindow(ctx, email, now.Add(-time.Hour))
	if err != nil {
		return CodeSent{}, err
	}
	if sent >= s.cfg.MaxCodesPerHour {
		return CodeSent{}, &RateLimitError{RetryAfter: firstSentAt.Add(time.Hour).Sub(now)}
	}

	code, err := newCode()
	if err != nil {
		return CodeSent{}, err
	}
	if err := s.store.InsertCode(ctx, Code{
		Email:     email,
		Hash:      hashCode(s.codeKey, email, code),
		CreatedAt: now,
		ExpiresAt: now.Add(s.cfg.CodeTTL),
	}); err != nil {
		return CodeSent{}, err
	}
	if err := s.mailer.Send(ctx, codeEmail(email, code, users.NormaliseLocale(locale), s.cfg.CodeTTL)); err != nil {
		return CodeSent{}, fmt.Errorf("send sign-in code: %w", err)
	}
	// Housekeeping; a failure here doesn't affect this sign-in.
	_ = s.store.DeleteCodesBefore(ctx, now.Add(-codeRetention))

	return CodeSent{ResendAfter: s.cfg.ResendAfter, ExpiresIn: s.cfg.CodeTTL}, nil
}

// VerifyCode checks the latest code sent to the email and signs the user in,
// creating the account on first sign-in. displayName is used only when the
// account is created.
func (s *Service) VerifyCode(ctx context.Context, rawEmail, code string, displayName *string, locale string) (Session, error) {
	email, err := NormaliseEmail(rawEmail)
	if err != nil {
		return Session{}, err
	}
	now := s.clock.Now()

	stored, err := s.store.LatestCode(ctx, email)
	if errors.Is(err, ErrNotFound) {
		return Session{}, ErrCodeExpired
	}
	if err != nil {
		return Session{}, err
	}
	if stored.ConsumedAt != nil || !now.Before(stored.ExpiresAt) {
		return Session{}, ErrCodeExpired
	}
	if stored.Attempts >= s.cfg.MaxAttempts {
		return Session{}, ErrTooManyAttempts
	}
	if !hmac.Equal(stored.Hash, hashCode(s.codeKey, email, strings.TrimSpace(code))) {
		attempts, err := s.store.IncrementAttempts(ctx, stored.ID)
		if err != nil {
			return Session{}, err
		}
		if attempts >= s.cfg.MaxAttempts {
			return Session{}, ErrTooManyAttempts
		}
		return Session{}, ErrCodeInvalid
	}
	// Only one of two simultaneous requests with the right code wins.
	ok, err := s.store.ConsumeCode(ctx, stored.ID, now)
	if err != nil {
		return Session{}, err
	}
	if !ok {
		return Session{}, ErrCodeExpired
	}

	user, isNew, err := s.userForIdentity(ctx, ProviderEmail, email, func() (users.User, bool, error) {
		return s.users.FindOrCreateByEmail(ctx, email, displayName, locale)
	})
	if err != nil {
		return Session{}, err
	}
	return s.startSession(ctx, user, isNew, uuid.Must(uuid.NewV7()))
}

// SignInWithProvider verifies a Google or Apple ID token and signs the user
// in. An account with the same verified email is reused.
func (s *Service) SignInWithProvider(ctx context.Context, provider, idToken, nonce string, displayName *string, locale string) (Session, error) {
	verifier := s.providers[provider]
	if verifier == nil {
		return Session{}, ErrProviderDisabled
	}
	identity, err := verifier.Verify(ctx, idToken, nonce)
	if err != nil {
		return Session{}, err
	}
	name := displayName
	if identity.Name != "" {
		name = &identity.Name
	}

	user, isNew, err := s.userForIdentity(ctx, provider, identity.Subject, func() (users.User, bool, error) {
		if identity.EmailVerified && identity.Email != "" {
			email, err := NormaliseEmail(identity.Email)
			if err == nil {
				return s.users.FindOrCreateByEmail(ctx, email, name, locale)
			}
		}
		u, err := s.users.CreateWithoutEmail(ctx, name, locale)
		return u, err == nil, err
	})
	if err != nil {
		return Session{}, err
	}
	return s.startSession(ctx, user, isNew, uuid.Must(uuid.NewV7()))
}

// userForIdentity returns the user linked to a sign-in method, linking one
// from create when there is none yet.
func (s *Service) userForIdentity(ctx context.Context, provider, subject string, create func() (users.User, bool, error)) (users.User, bool, error) {
	userID, err := s.store.FindIdentity(ctx, provider, subject)
	if err == nil {
		u, err := s.users.Get(ctx, userID)
		return u, false, err
	}
	if !errors.Is(err, ErrNotFound) {
		return users.User{}, false, err
	}
	u, isNew, err := create()
	if err != nil {
		return users.User{}, false, err
	}
	if err := s.store.InsertIdentity(ctx, u.ID, provider, subject, s.clock.Now()); err != nil {
		return users.User{}, false, err
	}
	// A simultaneous first sign-in may have linked the identity first.
	if linked, err := s.store.FindIdentity(ctx, provider, subject); err == nil && linked != u.ID {
		u, err = s.users.Get(ctx, linked)
		return u, false, err
	}
	return u, isNew, nil
}

// Refresh swaps a refresh token for a new session. A token works once;
// presenting a used one revokes its whole family, in case it was stolen.
func (s *Service) Refresh(ctx context.Context, token string) (Session, error) {
	now := s.clock.Now()
	stored, err := s.store.FindRefreshToken(ctx, hashRefreshToken(token))
	if errors.Is(err, ErrNotFound) {
		return Session{}, ErrTokenInvalid
	}
	if err != nil {
		return Session{}, err
	}
	if stored.RevokedAt != nil {
		if err := s.store.RevokeRefreshFamily(ctx, stored.FamilyID, now); err != nil {
			return Session{}, err
		}
		return Session{}, ErrTokenInvalid
	}
	if !now.Before(stored.ExpiresAt) {
		return Session{}, ErrTokenInvalid
	}
	ok, err := s.store.RevokeRefreshToken(ctx, stored.ID, now)
	if err != nil {
		return Session{}, err
	}
	if !ok {
		// Used by a simultaneous request: treat it as reuse.
		if err := s.store.RevokeRefreshFamily(ctx, stored.FamilyID, now); err != nil {
			return Session{}, err
		}
		return Session{}, ErrTokenInvalid
	}

	user, err := s.users.Get(ctx, stored.UserID)
	if errors.Is(err, users.ErrNotFound) {
		return Session{}, ErrTokenInvalid
	}
	if err != nil {
		return Session{}, err
	}
	return s.startSession(ctx, user, false, stored.FamilyID)
}

// Logout revokes the session the refresh token belongs to. Unknown tokens
// are ignored.
func (s *Service) Logout(ctx context.Context, token string) error {
	stored, err := s.store.FindRefreshToken(ctx, hashRefreshToken(token))
	if errors.Is(err, ErrNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	return s.store.RevokeRefreshFamily(ctx, stored.FamilyID, s.clock.Now())
}

func (s *Service) startSession(ctx context.Context, user users.User, isNew bool, familyID uuid.UUID) (Session, error) {
	now := s.clock.Now()
	access, accessExpires, err := s.issueAccessToken(user.ID, user.Role, now)
	if err != nil {
		return Session{}, err
	}
	refresh, hash, err := newRefreshToken()
	if err != nil {
		return Session{}, err
	}
	refreshExpires := now.Add(s.cfg.RefreshTTL)
	if err := s.store.InsertRefreshToken(ctx, RefreshToken{
		UserID:    user.ID,
		FamilyID:  familyID,
		Hash:      hash,
		CreatedAt: now,
		ExpiresAt: refreshExpires,
	}); err != nil {
		return Session{}, err
	}
	return Session{
		AccessToken:      access,
		AccessExpiresAt:  accessExpires,
		RefreshToken:     refresh,
		RefreshExpiresAt: refreshExpires,
		User:             user,
		IsNewUser:        isNew,
	}, nil
}
