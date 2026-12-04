package auth

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"slices"
	"time"

	"github.com/MicahParks/keyfunc/v3"
	"github.com/golang-jwt/jwt/v5"

	"loopi/backend/internal/platform/clock"
)

// ProviderIdentity is who a verified ID token says the user is.
type ProviderIdentity struct {
	Subject       string
	Email         string
	EmailVerified bool
	Name          string
}

// IDTokenVerifier checks an ID token from a sign-in provider.
type IDTokenVerifier interface {
	Verify(ctx context.Context, idToken, nonce string) (ProviderIdentity, error)
}

// Public signing keys of the providers.
const (
	googleKeysURL = "https://www.googleapis.com/oauth2/v3/certs"
	appleKeysURL  = "https://appleid.apple.com/auth/keys"
)

type nonceRule int

const (
	// nonceIfSent checks the nonce claim against the raw nonce when the app
	// sent one (Google).
	nonceIfSent nonceRule = iota
	// nonceHashedRequired requires a nonce, carried as its SHA-256 hex (Apple).
	nonceHashedRequired
)

// clockSkew is how far provider and server clocks may disagree.
const clockSkew = 30 * time.Second

type jwtVerifier struct {
	keys      jwt.Keyfunc
	issuers   []string
	audiences []string
	nonce     nonceRule
	clock     clock.Clock
}

// NewGoogleVerifier accepts Google ID tokens issued to one of clientIDs.
// Google's keys are fetched now and refreshed until ctx ends.
func NewGoogleVerifier(ctx context.Context, clientIDs []string, c clock.Clock) (IDTokenVerifier, error) {
	keys, err := keyfunc.NewDefaultCtx(ctx, []string{googleKeysURL})
	if err != nil {
		return nil, fmt.Errorf("load Google keys: %w", err)
	}
	return newGoogleVerifier(keys.Keyfunc, clientIDs, c), nil
}

// NewAppleVerifier accepts Apple ID tokens issued to one of clientIDs (the
// app's bundle ID). Apple's keys are fetched now and refreshed until ctx ends.
func NewAppleVerifier(ctx context.Context, clientIDs []string, c clock.Clock) (IDTokenVerifier, error) {
	keys, err := keyfunc.NewDefaultCtx(ctx, []string{appleKeysURL})
	if err != nil {
		return nil, fmt.Errorf("load Apple keys: %w", err)
	}
	return newAppleVerifier(keys.Keyfunc, clientIDs, c), nil
}

func newGoogleVerifier(keys jwt.Keyfunc, clientIDs []string, c clock.Clock) *jwtVerifier {
	return &jwtVerifier{
		keys:      keys,
		issuers:   []string{"https://accounts.google.com", "accounts.google.com"},
		audiences: clientIDs,
		nonce:     nonceIfSent,
		clock:     c,
	}
}

func newAppleVerifier(keys jwt.Keyfunc, clientIDs []string, c clock.Clock) *jwtVerifier {
	return &jwtVerifier{
		keys:      keys,
		issuers:   []string{"https://appleid.apple.com"},
		audiences: clientIDs,
		nonce:     nonceHashedRequired,
		clock:     c,
	}
}

type idTokenClaims struct {
	jwt.RegisteredClaims
	Email         string   `json:"email"`
	EmailVerified flexBool `json:"email_verified"`
	Nonce         string   `json:"nonce"`
	Name          string   `json:"name"`
}

// Verify checks the signature, issuer, audience, expiry and nonce.
func (v *jwtVerifier) Verify(_ context.Context, idToken, nonce string) (ProviderIdentity, error) {
	var claims idTokenClaims
	_, err := jwt.ParseWithClaims(idToken, &claims, v.keys,
		jwt.WithValidMethods([]string{"RS256", "ES256"}),
		jwt.WithExpirationRequired(),
		jwt.WithIssuedAt(),
		jwt.WithLeeway(clockSkew),
		jwt.WithTimeFunc(v.clock.Now),
	)
	if err != nil {
		return ProviderIdentity{}, ErrTokenInvalid
	}
	if !slices.Contains(v.issuers, claims.Issuer) || claims.Subject == "" {
		return ProviderIdentity{}, ErrTokenInvalid
	}
	if !slices.ContainsFunc(claims.Audience, func(a string) bool { return slices.Contains(v.audiences, a) }) {
		return ProviderIdentity{}, ErrTokenInvalid
	}
	if !v.nonceMatches(claims.Nonce, nonce) {
		return ProviderIdentity{}, ErrTokenInvalid
	}
	return ProviderIdentity{
		Subject:       claims.Subject,
		Email:         claims.Email,
		EmailVerified: bool(claims.EmailVerified),
		Name:          claims.Name,
	}, nil
}

func (v *jwtVerifier) nonceMatches(claim, raw string) bool {
	switch v.nonce {
	case nonceHashedRequired:
		if raw == "" {
			return false
		}
		sum := sha256.Sum256([]byte(raw))
		return claim == hex.EncodeToString(sum[:])
	default:
		return raw == "" || claim == raw
	}
}

// flexBool reads true from either a JSON boolean or the string "true";
// Apple has sent both.
type flexBool bool

func (b *flexBool) UnmarshalJSON(data []byte) error {
	var v any
	if err := json.Unmarshal(data, &v); err != nil {
		return err
	}
	switch t := v.(type) {
	case bool:
		*b = flexBool(t)
	case string:
		*b = flexBool(t == "true")
	}
	return nil
}
