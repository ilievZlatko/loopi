package auth

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"

	"github.com/google/uuid"

	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/users"
)

// Config sets the auth rules. DefaultConfig holds the values from the
// security checklist in tech-stack.md.
type Config struct {
	Secret     []byte
	AccessTTL  time.Duration
	RefreshTTL time.Duration
	Password   PasswordParams
	// MaxPasswordFailures wrong passwords in a row lock the account for LockFor.
	MaxPasswordFailures int
	LockFor             time.Duration
}

// DefaultConfig returns the standard rules with the given secret.
func DefaultConfig(secret []byte) Config {
	return Config{
		Secret:              secret,
		AccessTTL:           15 * time.Minute,
		RefreshTTL:          30 * 24 * time.Hour,
		Password:            DefaultPasswordParams,
		MaxPasswordFailures: 10,
		LockFor:             15 * time.Minute,
	}
}

// Users is what auth needs from the users module.
type Users interface {
	Get(ctx context.Context, id uuid.UUID) (users.User, error)
	FindOrCreateByEmail(ctx context.Context, email string, displayName *string, locale string) (users.User, bool, error)
	CreateWithEmail(ctx context.Context, email string, displayName *string, locale string) (users.User, error)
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

// Service is the auth module's entry point.
type Service struct {
	cfg       Config
	store     Store
	users     Users
	clock     clock.Clock
	providers map[string]IDTokenVerifier

	accessKey []byte
	// dummyHash is checked when an email has no account, so a login takes
	// as long whether or not the email is registered.
	dummyHash string
}

// NewService returns an auth service. providers maps "google" and "apple" to
// their verifiers; a missing entry means that provider is off.
func NewService(cfg Config, store Store, u Users, c clock.Clock, providers map[string]IDTokenVerifier) (*Service, error) {
	if len(cfg.Secret) == 0 {
		return nil, errEmptySecret
	}
	random := make([]byte, 16)
	if _, err := rand.Read(random); err != nil {
		return nil, err
	}
	dummy, err := hashPassword(hex.EncodeToString(random), cfg.Password)
	if err != nil {
		return nil, err
	}
	return &Service{
		cfg:       cfg,
		store:     store,
		users:     u,
		clock:     c,
		providers: providers,
		accessKey: deriveKey(cfg.Secret, "access-token"),
		dummyHash: dummy,
	}, nil
}

// ProviderEnabled reports whether Google or Apple sign-in is configured.
func (s *Service) ProviderEnabled(provider string) bool {
	return s.providers[provider] != nil
}

// Register creates an account that signs in with an email and a password,
// and signs it in. displayName is optional.
func (s *Service) Register(ctx context.Context, rawEmail, password string, displayName *string, locale string) (Session, error) {
	email, err := NormaliseEmail(rawEmail)
	if err != nil {
		return Session{}, err
	}
	if err := checkPassword(password); err != nil {
		return Session{}, err
	}
	if _, err := s.store.FindIdentity(ctx, ProviderEmail, email); err == nil {
		return Session{}, ErrEmailTaken
	} else if !errors.Is(err, ErrNotFound) {
		return Session{}, err
	}
	hash, err := hashPassword(password, s.cfg.Password)
	if err != nil {
		return Session{}, err
	}

	// The users module refuses an email that already has an account, also
	// one made with Google or Apple, and settles two sign-ups at once.
	user, err := s.users.CreateWithEmail(ctx, email, displayName, locale)
	if errors.Is(err, users.ErrEmailTaken) {
		return Session{}, ErrEmailTaken
	}
	if err != nil {
		return Session{}, err
	}
	now := s.clock.Now()
	if err := s.store.InsertIdentity(ctx, user.ID, ProviderEmail, email, now); err != nil {
		return Session{}, err
	}
	if err := s.store.InsertPassword(ctx, user.ID, hash, now); err != nil {
		return Session{}, err
	}
	return s.startSession(ctx, user, true, uuid.Must(uuid.NewV7()))
}

// Login checks an email and password. A wrong password and an unknown email
// fail the same way. Too many wrong passwords in a row lock the account.
func (s *Service) Login(ctx context.Context, rawEmail, password string) (Session, error) {
	email, err := NormaliseEmail(rawEmail)
	if err != nil {
		return Session{}, err
	}
	cred, err := s.passwordFor(ctx, email)
	if errors.Is(err, ErrNotFound) {
		_, _ = verifyPassword(password, s.dummyHash)
		return Session{}, ErrInvalidCredentials
	}
	if err != nil {
		return Session{}, err
	}

	now := s.clock.Now()
	if cred.LockedUntil != nil && now.Before(*cred.LockedUntil) {
		return Session{}, &RateLimitError{RetryAfter: cred.LockedUntil.Sub(now)}
	}
	ok, err := verifyPassword(password, cred.Hash)
	if err != nil {
		return Session{}, err
	}
	if !ok {
		failures, lock := cred.FailedAttempts+1, (*time.Time)(nil)
		if failures >= s.cfg.MaxPasswordFailures {
			until := now.Add(s.cfg.LockFor)
			failures, lock = 0, &until
		}
		if err := s.store.SetPasswordFailures(ctx, cred.UserID, failures, lock, now); err != nil {
			return Session{}, err
		}
		return Session{}, ErrInvalidCredentials
	}
	if cred.FailedAttempts > 0 || cred.LockedUntil != nil {
		if err := s.store.SetPasswordFailures(ctx, cred.UserID, 0, nil, now); err != nil {
			return Session{}, err
		}
	}

	user, err := s.users.Get(ctx, cred.UserID)
	if errors.Is(err, users.ErrNotFound) {
		return Session{}, ErrInvalidCredentials
	}
	if err != nil {
		return Session{}, err
	}
	return s.startSession(ctx, user, false, uuid.Must(uuid.NewV7()))
}

// passwordFor returns the password of the account that signs in with email.
func (s *Service) passwordFor(ctx context.Context, email string) (PasswordCredential, error) {
	userID, err := s.store.FindIdentity(ctx, ProviderEmail, email)
	if err != nil {
		return PasswordCredential{}, err
	}
	return s.store.FindPassword(ctx, userID)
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
