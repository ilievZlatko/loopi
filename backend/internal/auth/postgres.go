package auth

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"loopi/backend/internal/auth/authdb"
	"loopi/backend/internal/platform/db"
)

// PostgresStore keeps the auth tables in PostgreSQL.
type PostgresStore struct {
	q *authdb.Queries
}

// NewPostgresStore returns a store backed by pool.
func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{q: authdb.New(pool)}
}

// InsertPassword implements Store.
func (s *PostgresStore) InsertPassword(ctx context.Context, userID uuid.UUID, hash string, at time.Time) error {
	return s.q.InsertPassword(ctx, authdb.InsertPasswordParams{UserID: userID, PasswordHash: hash, CreatedAt: at})
}

// FindPassword implements Store.
func (s *PostgresStore) FindPassword(ctx context.Context, userID uuid.UUID) (PasswordCredential, error) {
	row, err := s.q.FindPassword(ctx, userID)
	if err != nil {
		return PasswordCredential{}, notFound(err)
	}
	return PasswordCredential{
		UserID: row.UserID, Hash: row.PasswordHash, FailedAttempts: int(row.FailedAttempts), LockedUntil: row.LockedUntil,
	}, nil
}

// SetPasswordFailures implements Store.
func (s *PostgresStore) SetPasswordFailures(ctx context.Context, userID uuid.UUID, failures int, lockedUntil *time.Time, at time.Time) error {
	return s.q.SetPasswordFailures(ctx, authdb.SetPasswordFailuresParams{
		UserID: userID, FailedAttempts: int32(failures), LockedUntil: lockedUntil, UpdatedAt: at,
	})
}

// FindIdentity implements Store.
func (s *PostgresStore) FindIdentity(ctx context.Context, provider, subject string) (uuid.UUID, error) {
	id, err := s.q.FindIdentity(ctx, authdb.FindIdentityParams{Provider: provider, Subject: subject})
	return id, notFound(err)
}

// InsertIdentity implements Store.
func (s *PostgresStore) InsertIdentity(ctx context.Context, userID uuid.UUID, provider, subject string, at time.Time) error {
	return s.q.InsertIdentity(ctx, authdb.InsertIdentityParams{
		UserID: userID, Provider: provider, Subject: subject, CreatedAt: at,
	})
}

// InsertRefreshToken implements Store.
func (s *PostgresStore) InsertRefreshToken(ctx context.Context, t RefreshToken) error {
	return s.q.InsertRefreshToken(ctx, authdb.InsertRefreshTokenParams{
		UserID: t.UserID, FamilyID: t.FamilyID, TokenHash: t.Hash, CreatedAt: t.CreatedAt, ExpiresAt: t.ExpiresAt,
	})
}

// FindRefreshToken implements Store.
func (s *PostgresStore) FindRefreshToken(ctx context.Context, hash []byte) (RefreshToken, error) {
	row, err := s.q.FindRefreshToken(ctx, hash)
	if err != nil {
		return RefreshToken{}, notFound(err)
	}
	return RefreshToken{
		ID: row.ID, UserID: row.UserID, FamilyID: row.FamilyID, Hash: row.TokenHash,
		CreatedAt: row.CreatedAt, ExpiresAt: row.ExpiresAt, RevokedAt: row.RevokedAt,
	}, nil
}

// RevokeRefreshToken implements Store.
func (s *PostgresStore) RevokeRefreshToken(ctx context.Context, id uuid.UUID, at time.Time) (bool, error) {
	n, err := s.q.RevokeRefreshToken(ctx, authdb.RevokeRefreshTokenParams{ID: id, RevokedAt: &at})
	return n == 1, err
}

// RevokeRefreshFamily implements Store.
func (s *PostgresStore) RevokeRefreshFamily(ctx context.Context, familyID uuid.UUID, at time.Time) error {
	return s.q.RevokeRefreshFamily(ctx, authdb.RevokeRefreshFamilyParams{FamilyID: familyID, RevokedAt: &at})
}

func notFound(err error) error {
	if db.IsNotFound(err) {
		return ErrNotFound
	}
	return err
}
