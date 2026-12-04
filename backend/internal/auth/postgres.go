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

// InsertCode implements Store.
func (s *PostgresStore) InsertCode(ctx context.Context, c Code) error {
	return s.q.InsertCode(ctx, authdb.InsertCodeParams{
		Email: c.Email, CodeHash: c.Hash, CreatedAt: c.CreatedAt, ExpiresAt: c.ExpiresAt,
	})
}

// LatestCode implements Store.
func (s *PostgresStore) LatestCode(ctx context.Context, email string) (Code, error) {
	row, err := s.q.LatestCode(ctx, email)
	if err != nil {
		return Code{}, notFound(err)
	}
	return Code{
		ID: row.ID, Email: row.Email, Hash: row.CodeHash, Attempts: int(row.Attempts),
		CreatedAt: row.CreatedAt, ExpiresAt: row.ExpiresAt, ConsumedAt: row.ConsumedAt,
	}, nil
}

// CodeWindow implements Store.
func (s *PostgresStore) CodeWindow(ctx context.Context, email string, since time.Time) (int, time.Time, error) {
	row, err := s.q.CodeWindow(ctx, authdb.CodeWindowParams{Email: email, Since: since})
	return int(row.Sent), row.FirstSentAt, err
}

// IncrementAttempts implements Store.
func (s *PostgresStore) IncrementAttempts(ctx context.Context, id uuid.UUID) (int, error) {
	n, err := s.q.IncrementCodeAttempts(ctx, id)
	return int(n), err
}

// ConsumeCode implements Store.
func (s *PostgresStore) ConsumeCode(ctx context.Context, id uuid.UUID, at time.Time) (bool, error) {
	n, err := s.q.ConsumeCode(ctx, authdb.ConsumeCodeParams{ID: id, ConsumedAt: &at})
	return n == 1, err
}

// DeleteCodesBefore implements Store.
func (s *PostgresStore) DeleteCodesBefore(ctx context.Context, before time.Time) error {
	return s.q.DeleteCodesBefore(ctx, before)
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
