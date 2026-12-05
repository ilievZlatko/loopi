package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"

	"loopi/backend/internal/platform/db/dbtest"
	"loopi/backend/internal/users"
)

func TestMemoryStore(t *testing.T) {
	testStore(t, NewMemoryStore(), func() uuid.UUID { return uuid.New() })
}

func TestPostgresStore(t *testing.T) {
	pool := dbtest.New(t)
	people := users.NewPostgresStore(pool)
	// Identities and tokens point at real users in PostgreSQL.
	newUser := func() uuid.UUID {
		u, _, err := people.Insert(context.Background(), users.NewUser{Locale: "en"}, time.Now())
		if err != nil {
			t.Fatal(err)
		}
		return u.ID
	}
	testStore(t, NewPostgresStore(pool), newUser)
}

// testStore is the contract every Store meets, so MemoryStore can stand in
// for PostgresStore in the service tests.
func testStore(t *testing.T, s Store, newUser func() uuid.UUID) {
	ctx := context.Background()
	t0 := time.Date(2026, 12, 4, 9, 0, 0, 0, time.UTC)

	t.Run("passwords", func(t *testing.T) {
		user := newUser()
		if _, err := s.FindPassword(ctx, user); !errors.Is(err, ErrNotFound) {
			t.Fatalf("none yet: err = %v", err)
		}
		if err := s.InsertPassword(ctx, user, "$argon2id$hash", t0); err != nil {
			t.Fatal(err)
		}
		if err := s.InsertPassword(ctx, user, "$argon2id$other", t0); err == nil {
			t.Error("a second password for one account should fail")
		}
		got, err := s.FindPassword(ctx, user)
		if err != nil || got.UserID != user || got.Hash != "$argon2id$hash" || got.FailedAttempts != 0 || got.LockedUntil != nil {
			t.Fatalf("find: %+v, %v", got, err)
		}

		until := t0.Add(15 * time.Minute)
		if err := s.SetPasswordFailures(ctx, user, 3, &until, t0); err != nil {
			t.Fatal(err)
		}
		got, _ = s.FindPassword(ctx, user)
		if got.FailedAttempts != 3 || got.LockedUntil == nil || !got.LockedUntil.Equal(until) {
			t.Errorf("after failures: %+v", got)
		}
		if err := s.SetPasswordFailures(ctx, user, 0, nil, t0); err != nil {
			t.Fatal(err)
		}
		if got, _ = s.FindPassword(ctx, user); got.FailedAttempts != 0 || got.LockedUntil != nil {
			t.Errorf("after reset: %+v", got)
		}
	})

	t.Run("identities", func(t *testing.T) {
		ana, bob := newUser(), newUser()
		if _, err := s.FindIdentity(ctx, ProviderGoogle, "g-1"); !errors.Is(err, ErrNotFound) {
			t.Fatalf("none yet: err = %v", err)
		}
		if err := s.InsertIdentity(ctx, ana, ProviderGoogle, "g-1", t0); err != nil {
			t.Fatal(err)
		}
		// A second link for the same account is ignored.
		if err := s.InsertIdentity(ctx, bob, ProviderGoogle, "g-1", t0); err != nil {
			t.Fatal(err)
		}
		if got, err := s.FindIdentity(ctx, ProviderGoogle, "g-1"); err != nil || got != ana {
			t.Fatalf("find: %v, %v; want %v", got, err, ana)
		}
		if _, err := s.FindIdentity(ctx, ProviderApple, "g-1"); !errors.Is(err, ErrNotFound) {
			t.Errorf("other provider: err = %v", err)
		}
	})

	t.Run("refresh tokens", func(t *testing.T) {
		user, family := newUser(), uuid.New()
		for _, hash := range [][]byte{[]byte("hash-a"), []byte("hash-b")} {
			if err := s.InsertRefreshToken(ctx, RefreshToken{UserID: user, FamilyID: family, Hash: hash, CreatedAt: t0, ExpiresAt: t0.Add(time.Hour)}); err != nil {
				t.Fatal(err)
			}
		}
		a, err := s.FindRefreshToken(ctx, []byte("hash-a"))
		if err != nil || a.UserID != user || a.FamilyID != family || a.RevokedAt != nil || !a.ExpiresAt.Equal(t0.Add(time.Hour)) {
			t.Fatalf("find: %+v, %v", a, err)
		}
		if _, err := s.FindRefreshToken(ctx, []byte("nope")); !errors.Is(err, ErrNotFound) {
			t.Errorf("unknown: err = %v", err)
		}

		if ok, err := s.RevokeRefreshToken(ctx, a.ID, t0); err != nil || !ok {
			t.Fatalf("revoke: %v, %v", ok, err)
		}
		if ok, err := s.RevokeRefreshToken(ctx, a.ID, t0); err != nil || ok {
			t.Fatalf("revoke twice: %v, %v", ok, err)
		}

		if err := s.RevokeRefreshFamily(ctx, family, t0); err != nil {
			t.Fatal(err)
		}
		if b, _ := s.FindRefreshToken(ctx, []byte("hash-b")); b.RevokedAt == nil {
			t.Error("family revoke left a token active")
		}
	})
}
