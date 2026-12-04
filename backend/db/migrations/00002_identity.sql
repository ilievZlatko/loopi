-- Identity tables. `users` belongs to the users module; the other three
-- belong to the auth module. Times are written by the API's clock, in UTC.

-- +goose Up
CREATE TABLE users (
    id           uuid        PRIMARY KEY DEFAULT uuidv7(),
    email        text        UNIQUE,
    display_name text,
    role         text        NOT NULL DEFAULT 'rider' CHECK (role IN ('rider', 'inspector')),
    locale       text        NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'bg')),
    created_at   timestamptz NOT NULL,
    updated_at   timestamptz NOT NULL
);

-- One row per way of signing in: an email address, a Google or an Apple account.
CREATE TABLE auth_identities (
    id         uuid        PRIMARY KEY DEFAULT uuidv7(),
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    provider   text        NOT NULL CHECK (provider IN ('email', 'google', 'apple')),
    subject    text        NOT NULL,
    created_at timestamptz NOT NULL,
    UNIQUE (provider, subject)
);
CREATE INDEX auth_identities_user_id ON auth_identities (user_id);

-- Sign-in codes, stored as an HMAC. Rows are deleted a day after creation.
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

-- Refresh tokens, stored as a SHA-256 hash. Each sign-in starts a family;
-- every refresh adds a token to it, and reuse of an old one revokes it all.
CREATE TABLE refresh_tokens (
    id         uuid        PRIMARY KEY DEFAULT uuidv7(),
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    family_id  uuid        NOT NULL,
    token_hash bytea       NOT NULL UNIQUE,
    created_at timestamptz NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz
);
CREATE INDEX refresh_tokens_family_id ON refresh_tokens (family_id);

-- +goose Down
DROP TABLE refresh_tokens;
DROP TABLE otp_codes;
DROP TABLE auth_identities;
DROP TABLE users;
