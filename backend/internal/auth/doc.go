// Package auth handles sign-in codes, Google and Apple sign-in, and sessions.
//
// It owns the auth_identities, otp_codes and refresh_tokens tables, and
// reaches accounts only through the users module's service.
package auth
