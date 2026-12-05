package auth

import (
	"context"
	"time"

	"github.com/google/uuid"
)

// Identity providers, as stored in auth_identities. "email" is an account
// that signs in with an email and a password; its subject is the email.
const (
	ProviderEmail  = "email"
	ProviderGoogle = "google"
	ProviderApple  = "apple"
)

// PasswordCredential is an account's password as stored: only its argon2id
// hash is kept, with a count of wrong tries in a row.
type PasswordCredential struct {
	UserID         uuid.UUID
	Hash           string
	FailedAttempts int
	LockedUntil    *time.Time
}

// RefreshToken is a refresh token as stored: only its SHA-256 hash is kept.
type RefreshToken struct {
	ID        uuid.UUID
	UserID    uuid.UUID
	FamilyID  uuid.UUID
	Hash      []byte
	CreatedAt time.Time
	ExpiresAt time.Time
	RevokedAt *time.Time
}

// Store persists the auth module's tables. Lookups that find nothing return
// ErrNotFound.
type Store interface {
	InsertPassword(ctx context.Context, userID uuid.UUID, hash string, at time.Time) error
	FindPassword(ctx context.Context, userID uuid.UUID) (PasswordCredential, error)
	// SetPasswordFailures records wrong tries in a row and any lock they caused.
	SetPasswordFailures(ctx context.Context, userID uuid.UUID, failures int, lockedUntil *time.Time, at time.Time) error

	FindIdentity(ctx context.Context, provider, subject string) (userID uuid.UUID, err error)
	// InsertIdentity links a sign-in method to a user. It does nothing if the
	// link exists.
	InsertIdentity(ctx context.Context, userID uuid.UUID, provider, subject string, at time.Time) error

	InsertRefreshToken(ctx context.Context, t RefreshToken) error
	FindRefreshToken(ctx context.Context, hash []byte) (RefreshToken, error)
	// RevokeRefreshToken revokes one token. It returns false if it already was.
	RevokeRefreshToken(ctx context.Context, id uuid.UUID, at time.Time) (bool, error)
	RevokeRefreshFamily(ctx context.Context, familyID uuid.UUID, at time.Time) error
}
