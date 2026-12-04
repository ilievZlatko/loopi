package auth

import (
	"context"
	"time"

	"github.com/google/uuid"
)

// Identity providers, as stored in auth_identities.
const (
	ProviderEmail  = "email"
	ProviderGoogle = "google"
	ProviderApple  = "apple"
)

// Code is a sign-in code as stored: only its HMAC is kept.
type Code struct {
	ID         uuid.UUID
	Email      string
	Hash       []byte
	Attempts   int
	CreatedAt  time.Time
	ExpiresAt  time.Time
	ConsumedAt *time.Time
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
	InsertCode(ctx context.Context, c Code) error
	LatestCode(ctx context.Context, email string) (Code, error)
	// CodeWindow counts the codes sent to email after since, and returns when
	// the first of them was sent (since itself when none were).
	CodeWindow(ctx context.Context, email string, since time.Time) (sent int, firstSentAt time.Time, err error)
	IncrementAttempts(ctx context.Context, id uuid.UUID) (int, error)
	// ConsumeCode marks a code used. It returns false if it already was.
	ConsumeCode(ctx context.Context, id uuid.UUID, at time.Time) (bool, error)
	DeleteCodesBefore(ctx context.Context, before time.Time) error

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
