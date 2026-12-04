// Package db holds the SQL migrations, embedded into the API binary.
package db

import "embed"

// Migrations are the goose migration files.
//
//go:embed migrations/*.sql
var Migrations embed.FS
