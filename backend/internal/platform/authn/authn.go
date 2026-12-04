// Package authn carries the signed-in user through a request's context.
// It sits in platform so every module can read it without importing auth.
package authn

import (
	"context"

	"github.com/google/uuid"
)

// Principal is the user a request acts for.
type Principal struct {
	UserID uuid.UUID
	Role   string
}

type contextKey struct{}

// WithPrincipal returns a context that carries p.
func WithPrincipal(ctx context.Context, p Principal) context.Context {
	return context.WithValue(ctx, contextKey{}, p)
}

// FromContext returns the principal, if the request was signed in.
func FromContext(ctx context.Context) (Principal, bool) {
	p, ok := ctx.Value(contextKey{}).(Principal)
	return p, ok
}
