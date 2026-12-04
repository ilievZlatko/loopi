package users

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"

	"loopi/backend/internal/platform/db/dbtest"
)

func TestMemoryStore(t *testing.T) { testStore(t, NewMemoryStore()) }

func TestPostgresStore(t *testing.T) { testStore(t, NewPostgresStore(dbtest.New(t))) }

// testStore is the contract every Store meets.
func testStore(t *testing.T, s Store) {
	ctx := context.Background()
	now := time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC)
	email := "ana@example.com"
	name := "Ana"

	u, ok, err := s.Insert(ctx, NewUser{Email: &email, DisplayName: &name, Locale: "bg"}, now)
	if err != nil || !ok {
		t.Fatalf("insert: %v, %v", ok, err)
	}
	if u.Role != RoleRider || u.Locale != "bg" || *u.Email != email || *u.DisplayName != name || !u.CreatedAt.Equal(now) {
		t.Errorf("inserted %+v", u)
	}

	if _, ok, err := s.Insert(ctx, NewUser{Email: &email, Locale: "en"}, now); err != nil || ok {
		t.Errorf("duplicate email: ok = %v, err = %v; want false, nil", ok, err)
	}

	if got, err := s.GetByEmail(ctx, email); err != nil || got.ID != u.ID {
		t.Errorf("by email: %+v, %v", got, err)
	}
	if got, err := s.Get(ctx, u.ID); err != nil || got.ID != u.ID {
		t.Errorf("by id: %+v, %v", got, err)
	}
	if _, err := s.Get(ctx, uuid.New()); !errors.Is(err, ErrNotFound) {
		t.Errorf("unknown id: err = %v", err)
	}
	if _, err := s.GetByEmail(ctx, "nobody@example.com"); !errors.Is(err, ErrNotFound) {
		t.Errorf("unknown email: err = %v", err)
	}

	// Accounts without an email don't clash with each other.
	for range 2 {
		if _, ok, err := s.Insert(ctx, NewUser{Locale: "en"}, now); err != nil || !ok {
			t.Fatalf("no-email insert: %v, %v", ok, err)
		}
	}
}
