package auth

import (
	"errors"
	"time"
)

// Errors returned by the service. The HTTP layer maps each to an error code.
var (
	ErrInvalidEmail       = errors.New("invalid email")
	ErrWeakPassword       = errors.New("password breaks the rules")
	ErrEmailTaken         = errors.New("email already has an account")
	ErrInvalidCredentials = errors.New("wrong email or password")
	ErrProviderDisabled   = errors.New("sign-in provider is not configured")
	ErrTokenInvalid       = errors.New("token is invalid")
	ErrNotFound           = errors.New("not found")
)

// RateLimitError means the caller must wait before trying again.
type RateLimitError struct {
	RetryAfter time.Duration
}

func (e *RateLimitError) Error() string {
	return "rate limited, retry after " + e.RetryAfter.String()
}
