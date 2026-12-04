// Package config reads the API settings from environment variables.
package config

import "os"

// Config holds the API settings.
type Config struct {
	// HTTPAddr is the address the API listens on.
	HTTPAddr string
}

// Load returns the settings, falling back to safe local defaults.
func Load() Config {
	return Config{
		HTTPAddr: envOr("LOOPI_HTTP_ADDR", "127.0.0.1:8080"),
	}
}

func envOr(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}
