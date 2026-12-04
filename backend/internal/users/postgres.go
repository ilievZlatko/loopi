package users

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"

	"loopi/backend/internal/platform/db"
	"loopi/backend/internal/users/usersdb"
)

// PostgresStore keeps users in PostgreSQL.
type PostgresStore struct {
	q *usersdb.Queries
}

// NewPostgresStore returns a store backed by pool.
func NewPostgresStore(pool *pgxpool.Pool) *PostgresStore {
	return &PostgresStore{q: usersdb.New(pool)}
}

// Get implements Store.
func (s *PostgresStore) Get(ctx context.Context, id uuid.UUID) (User, error) {
	row, err := s.q.GetUser(ctx, id)
	return fromRow(row, err)
}

// GetByEmail implements Store.
func (s *PostgresStore) GetByEmail(ctx context.Context, email string) (User, error) {
	row, err := s.q.GetUserByEmail(ctx, &email)
	return fromRow(row, err)
}

// Insert implements Store.
func (s *PostgresStore) Insert(ctx context.Context, u NewUser, now time.Time) (User, bool, error) {
	row, err := s.q.InsertUser(ctx, usersdb.InsertUserParams{
		Email:       u.Email,
		DisplayName: u.DisplayName,
		Locale:      u.Locale,
		Now:         now,
	})
	if db.IsNotFound(err) {
		return User{}, false, nil // ON CONFLICT: the email is taken
	}
	user, err := fromRow(row, err)
	return user, err == nil, err
}

func fromRow(row usersdb.User, err error) (User, error) {
	if db.IsNotFound(err) {
		return User{}, ErrNotFound
	}
	if err != nil {
		return User{}, err
	}
	return User{
		ID:          row.ID,
		Email:       row.Email,
		DisplayName: row.DisplayName,
		Role:        row.Role,
		Locale:      row.Locale,
		CreatedAt:   row.CreatedAt,
	}, nil
}
