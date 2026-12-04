-- name: GetUser :one
SELECT * FROM users WHERE id = $1;

-- name: GetUserByEmail :one
SELECT * FROM users WHERE email = $1;

-- Returns no row when the email is already taken; the caller then reads it.
-- name: InsertUser :one
INSERT INTO users (email, display_name, locale, created_at, updated_at)
VALUES (sqlc.narg('email'), sqlc.narg('display_name'), sqlc.arg('locale'), sqlc.arg('now'), sqlc.arg('now'))
ON CONFLICT (email) DO NOTHING
RETURNING *;
