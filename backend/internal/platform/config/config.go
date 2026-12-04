// Package config reads the API settings from environment variables.
package config

import (
	"fmt"
	"os"
	"strings"
)

// Config holds the API settings.
type Config struct {
	// HTTPAddr is the address the API listens on.
	HTTPAddr string
	// DatabaseURL is the PostgreSQL connection string.
	DatabaseURL string
	// SMTPAddr is the mail server, host:port. Mailpit locally.
	SMTPAddr string
	// MailFrom is the sender of sign-in emails.
	MailFrom string
	// AuthSecret signs access tokens and hashes sign-in codes. When empty, a
	// random one is made at start-up, so sessions don't survive a restart.
	AuthSecret []byte
	// GoogleClientIDs are the OAuth client IDs whose Google ID tokens are
	// accepted. Empty turns Google sign-in off.
	GoogleClientIDs []string
	// AppleClientIDs are the app bundle IDs (and service IDs) whose Apple ID
	// tokens are accepted. Empty turns Apple sign-in off.
	AppleClientIDs []string
}

// minSecretBytes is the shortest accepted AuthSecret.
const minSecretBytes = 32

// Load returns the settings, falling back to safe local defaults.
func Load() (Config, error) {
	cfg := Config{
		HTTPAddr:        envOr("LOOPI_HTTP_ADDR", "127.0.0.1:8080"),
		DatabaseURL:     envOr("LOOPI_DATABASE_URL", "postgres://loopi:loopi_local_dev@127.0.0.1:5432/loopi?sslmode=disable"),
		SMTPAddr:        envOr("LOOPI_SMTP_ADDR", "127.0.0.1:1025"),
		MailFrom:        envOr("LOOPI_MAIL_FROM", "Loopi <no-reply@loopi.local>"),
		AuthSecret:      []byte(os.Getenv("LOOPI_AUTH_SECRET")),
		GoogleClientIDs: list(os.Getenv("LOOPI_GOOGLE_CLIENT_IDS")),
		AppleClientIDs:  list(os.Getenv("LOOPI_APPLE_CLIENT_IDS")),
	}
	if n := len(cfg.AuthSecret); n > 0 && n < minSecretBytes {
		return Config{}, fmt.Errorf("LOOPI_AUTH_SECRET must be at least %d bytes, got %d", minSecretBytes, n)
	}
	return cfg, nil
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

// list splits a comma-separated value and drops empty items.
func list(value string) []string {
	var out []string
	for item := range strings.SplitSeq(value, ",") {
		if item = strings.TrimSpace(item); item != "" {
			out = append(out, item)
		}
	}
	return out
}
