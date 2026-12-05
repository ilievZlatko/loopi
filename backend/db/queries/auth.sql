-- name: InsertPassword :exec
INSERT INTO password_credentials (user_id, password_hash, created_at, updated_at)
VALUES ($1, $2, $3, $3);

-- name: FindPassword :one
SELECT * FROM password_credentials WHERE user_id = $1;

-- name: SetPasswordFailures :exec
UPDATE password_credentials
SET failed_attempts = $2, locked_until = $3, updated_at = $4
WHERE user_id = $1;

-- name: FindIdentity :one
SELECT user_id FROM auth_identities WHERE provider = $1 AND subject = $2;

-- name: InsertIdentity :exec
INSERT INTO auth_identities (user_id, provider, subject, created_at)
VALUES ($1, $2, $3, $4)
ON CONFLICT (provider, subject) DO NOTHING;

-- name: InsertRefreshToken :exec
INSERT INTO refresh_tokens (user_id, family_id, token_hash, created_at, expires_at)
VALUES ($1, $2, $3, $4, $5);

-- name: FindRefreshToken :one
SELECT * FROM refresh_tokens WHERE token_hash = $1;

-- name: RevokeRefreshToken :execrows
UPDATE refresh_tokens SET revoked_at = $2 WHERE id = $1 AND revoked_at IS NULL;

-- name: RevokeRefreshFamily :exec
UPDATE refresh_tokens SET revoked_at = $2 WHERE family_id = $1 AND revoked_at IS NULL;
