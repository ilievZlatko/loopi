// Package dbtest gives tests a fresh, migrated PostgreSQL database.
//
// Set LOOPI_TEST_DATABASE_URL to a server where the user may create
// databases (`make test` points it at the Docker one). Without it, tests that
// need PostgreSQL are skipped, except in CI, where they fail.
package dbtest

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"io"
	"log/slog"
	"net/url"
	"os"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"loopi/backend/internal/platform/db"
)

// New creates an empty database, applies the migrations and drops the
// database when the test ends.
func New(t *testing.T) *pgxpool.Pool {
	t.Helper()
	adminURL := os.Getenv("LOOPI_TEST_DATABASE_URL")
	if adminURL == "" {
		if os.Getenv("CI") != "" {
			t.Fatal("LOOPI_TEST_DATABASE_URL is not set")
		}
		t.Skip("LOOPI_TEST_DATABASE_URL is not set; run `make up` and `make test`")
	}
	ctx := context.Background()

	admin, err := pgx.Connect(ctx, adminURL)
	if err != nil {
		if os.Getenv("CI") == "" {
			t.Skipf("PostgreSQL is not reachable (%v); run `make up`", err)
		}
		t.Fatal(err)
	}
	b := make([]byte, 6)
	_, _ = rand.Read(b)
	name := "loopi_test_" + hex.EncodeToString(b)
	if _, err := admin.Exec(ctx, "CREATE DATABASE "+name); err != nil {
		t.Fatal(err)
	}

	u, err := url.Parse(adminURL)
	if err != nil {
		t.Fatal(err)
	}
	u.Path = "/" + name
	pool, err := db.Open(ctx, u.String())
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		pool.Close()
		_, _ = admin.Exec(context.Background(), "DROP DATABASE "+name+" WITH (FORCE)")
		_ = admin.Close(context.Background())
	})

	if err := db.Migrate(ctx, pool, slog.New(slog.NewTextHandler(io.Discard, nil))); err != nil {
		t.Fatal(err)
	}
	return pool
}
