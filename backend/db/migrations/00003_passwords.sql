-- Sign-in moves from emailed codes to passwords. Belongs to the auth module.

-- +goose Up
-- An argon2id hash per account that signs in with a password. Wrong
-- passwords in a row are counted, and lock the account for a while.
CREATE TABLE password_credentials (
    user_id         uuid        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    password_hash   text        NOT NULL,
    failed_attempts integer     NOT NULL DEFAULT 0,
    locked_until    timestamptz,
    created_at      timestamptz NOT NULL,
    updated_at      timestamptz NOT NULL
);

-- Accounts made with an emailed code and nothing else can't sign in any more.
-- Removing them frees their emails to register again.
DELETE FROM users u
WHERE EXISTS (SELECT 1 FROM auth_identities i WHERE i.user_id = u.id AND i.provider = 'email')
  AND NOT EXISTS (SELECT 1 FROM auth_identities i WHERE i.user_id = u.id AND i.provider <> 'email');

DROP TABLE otp_codes;

-- +goose Down
CREATE TABLE otp_codes (
    id          uuid        PRIMARY KEY DEFAULT uuidv7(),
    email       text        NOT NULL,
    code_hash   bytea       NOT NULL,
    attempts    integer     NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL,
    expires_at  timestamptz NOT NULL,
    consumed_at timestamptz
);
CREATE INDEX otp_codes_email_created_at ON otp_codes (email, created_at DESC);

DROP TABLE password_credentials;
