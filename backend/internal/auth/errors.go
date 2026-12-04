package auth

import (
	"errors"
	"time"
)

// Errors returned by the service. The HTTP layer maps each to an error code.
var (
	ErrInvalidEmail     = errors.New("invalid email")
	ErrCodeInvalid      = errors.New("wrong sign-in code")
	ErrCodeExpired      = errors.New("no active sign-in code")
	ErrTooManyAttempts  = errors.New("too many wrong codes")
	ErrProviderDisabled = errors.New("sign-in provider is not configured")
	ErrTokenInvalid     = errors.New("token is invalid")
	ErrNotFound         = errors.New("not found")
)

// RateLimitError means the caller must wait before trying again.
type RateLimitError struct {
	RetryAfter time.Duration
}

func (e *RateLimitError) Error() string {
	return "rate limited, retry after " + e.RetryAfter.String()
}
