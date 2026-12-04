// Package server puts the modules together behind one HTTP handler.
package server

import (
	"log/slog"
	"net/http"

	"loopi/backend/internal/api"
	"loopi/backend/internal/auth"
	"loopi/backend/internal/platform/clock"
	"loopi/backend/internal/platform/httpx"
	"loopi/backend/internal/users"
)

// Modules are the services the API serves.
type Modules struct {
	Auth  *auth.Service
	Users *users.Service
}

// The aliases give each embedded handler its own field name.
type (
	authEndpoints  = auth.Handler
	usersEndpoints = users.Handler
)

// endpoints implements the whole API contract by embedding each module's
// handler. The compiler checks that every operation has an implementation.
type endpoints struct {
	httpx.System
	*authEndpoints
	*usersEndpoints
}

var _ api.ServerInterface = endpoints{}

// New returns the API handler.
func New(logger *slog.Logger, c clock.Clock, m Modules) http.Handler {
	e := endpoints{
		authEndpoints:  auth.NewHandler(m.Auth, logger, c),
		usersEndpoints: users.NewHandler(m.Users),
	}
	return httpx.NewRouter(logger, e, m.Auth.Middleware)
}
