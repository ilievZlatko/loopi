-- name: InsertCode :exec
INSERT INTO otp_codes (email, code_hash, created_at, expires_at)
VALUES ($1, $2, $3, $4);

-- name: LatestCode :one
SELECT * FROM otp_codes
WHERE email = $1
ORDER BY created_at DESC
LIMIT 1;

-- How many codes this email got since a time, and when the first of them was
-- sent (the given time when there were none).
-- name: CodeWindow :one
SELECT count(*)::integer AS sent,
       coalesce(min(created_at), sqlc.arg('since'))::timestamptz AS first_sent_at
FROM otp_codes
WHERE email = sqlc.arg('email') AND created_at > sqlc.arg('since');

-- name: IncrementCodeAttempts :one
UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1 RETURNING attempts;

-- name: ConsumeCode :execrows
UPDATE otp_codes SET consumed_at = $2 WHERE id = $1 AND consumed_at IS NULL;

-- name: DeleteCodesBefore :exec
DELETE FROM otp_codes WHERE created_at < $1;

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
