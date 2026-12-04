package auth

import (
	"bytes"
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

	t.Run("codes", func(t *testing.T) {
		email := "codes@example.com"
		if _, err := s.LatestCode(ctx, email); !errors.Is(err, ErrNotFound) {
			t.Fatalf("no codes: err = %v", err)
		}
		sent, first, err := s.CodeWindow(ctx, email, t0)
		if err != nil || sent != 0 || !first.Equal(t0) {
			t.Fatalf("empty window: %d, %v, %v", sent, first, err)
		}

		for i, at := range []time.Time{t0.Add(time.Minute), t0.Add(3 * time.Minute)} {
			if err := s.InsertCode(ctx, Code{Email: email, Hash: []byte{byte(i)}, CreatedAt: at, ExpiresAt: at.Add(10 * time.Minute)}); err != nil {
				t.Fatal(err)
			}
		}
		latest, err := s.LatestCode(ctx, email)
		if err != nil || !bytes.Equal(latest.Hash, []byte{1}) || latest.Attempts != 0 || latest.ConsumedAt != nil {
			t.Fatalf("latest: %+v, %v", latest, err)
		}
		sent, first, err = s.CodeWindow(ctx, email, t0)
		if err != nil || sent != 2 || !first.Equal(t0.Add(time.Minute)) {
			t.Fatalf("window: %d, %v, %v", sent, first, err)
		}

		for want := 1; want <= 2; want++ {
			if n, err := s.IncrementAttempts(ctx, latest.ID); err != nil || n != want {
				t.Fatalf("attempts: %d, %v; want %d", n, err, want)
			}
		}

		at := t0.Add(4 * time.Minute)
		if ok, err := s.ConsumeCode(ctx, latest.ID, at); err != nil || !ok {
			t.Fatalf("consume: %v, %v", ok, err)
		}
		if ok, err := s.ConsumeCode(ctx, latest.ID, at); err != nil || ok {
			t.Fatalf("consume twice: %v, %v", ok, err)
		}
		if got, _ := s.LatestCode(ctx, email); got.ConsumedAt == nil || !got.ConsumedAt.Equal(at) {
			t.Errorf("consumed at = %v", got.ConsumedAt)
		}

		if err := s.DeleteCodesBefore(ctx, t0.Add(2*time.Minute)); err != nil {
			t.Fatal(err)
		}
		if sent, _, _ := s.CodeWindow(ctx, email, t0); sent != 1 {
			t.Errorf("after delete: %d codes, want 1", sent)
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
