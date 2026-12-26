import { sql } from 'drizzle-orm';
import {
  check,
  customType,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

// Each module owns its tables and is the only one that queries them.

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const id = () =>
  uuid('id')
    .primaryKey()
    .default(sql`uuidv7()`);

// ── users module ────────────────────────────────────────────────────────────

export const users = pgTable(
  'users',
  {
    id: id(),
    /** Lower-case. Null when a provider shared no verified email. */
    email: text('email').unique(),
    displayName: text('display_name'),
    role: text('role').notNull().default('rider'),
    locale: text('locale').notNull().default('en'),
    /** When the photo in `user_photos` last changed; null without one. */
    photoUpdatedAt: timestamp('photo_updated_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('users_role_check', sql`${t.role} = 'rider'`),
    check('users_locale_check', sql`${t.locale} in ('en', 'bg', 'uk', 'de')`),
  ],
);

/** Raw bytes (a JPEG). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/**
 * The rider's saved places: Home, Work, School and Gym at most once each, and
 * their own. Shown as shortcuts; deleted with the account.
 */
export const savedPlaces = pgTable(
  'saved_places',
  {
    /** The app's own: after a rider changes accounts, two of them can have the same one. */
    id: uuid('id').notNull(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** home, work, school, gym or other. */
    kind: text('kind').notNull(),
    /** The rider's label; for all but `other` the app shows its own word. */
    name: text('name').notNull(),
    /** Street and area, as place search or the map pin gave it. */
    address: text('address').notNull().default(''),
    lat: doublePrecision('lat').notNull(),
    lon: doublePrecision('lon').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    check('saved_places_kind_check', sql`${t.kind} in ('home', 'work', 'school', 'gym', 'other')`),
    uniqueIndex('saved_places_one_of_each_idx')
      .on(t.userId, t.kind)
      .where(sql`${t.kind} <> 'other'`),
  ],
);

/** The rider's photo, resized on the phone. Only its owner can read it. */
export const userPhotos = pgTable('user_photos', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  image: bytea('image').notNull(),
  contentType: text('content_type').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * The rider's favourite lines, by the timetable's line id (`varna:TASRUD_2`).
 * Deleted with the account.
 */
export const favouriteLines = pgTable(
  'favourite_lines',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    lineId: text('line_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.lineId] })],
);

/** The rider's favourite stops, by the timetable's stop id (`varna:1000`). */
export const favouriteStops = pgTable(
  'favourite_stops',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    stopId: text('stop_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stopId] })],
);

// ── auth module ─────────────────────────────────────────────────────────────

/** How a user signs in: an email, a Google account or an Apple ID. */
export const authIdentities = pgTable(
  'auth_identities',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    /** The email for `email`, the provider's user ID otherwise. */
    subject: text('subject').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    unique('auth_identities_provider_subject').on(t.provider, t.subject),
    index('auth_identities_user_id').on(t.userId),
    check('auth_identities_provider_check', sql`${t.provider} in ('email', 'google', 'apple')`),
  ],
);

export const passwordCredentials = pgTable('password_credentials', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  passwordHash: text('password_hash').notNull(),
  /** Wrong passwords in a row since the last success or lock. */
  failedAttempts: integer('failed_attempts').notNull().default(0),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Every token that grew from one sign-in shares a family. */
    familyId: uuid('family_id').notNull(),
    /** SHA-256 of the token, hex. The token itself is never stored. */
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: createdAt(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    /** When it was swapped for a new one. */
    usedAt: timestamp('used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('refresh_tokens_family_id').on(t.familyId),
    index('refresh_tokens_user_id').on(t.userId),
  ],
);

/** One open "forgot password" code per account. */
export const passwordResets = pgTable(
  'password_resets',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** HMAC of the code, keyed to the account. Hex. */
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    createdAt: createdAt(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId] })],
);
