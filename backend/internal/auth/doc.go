// Package auth handles email and password accounts, Google and Apple
// sign-in, and sessions.
//
// It owns the auth_identities, password_credentials and refresh_tokens
// tables, and reaches accounts only through the users module's service.
package auth
