import { sql } from 'drizzle-orm';
import {
  boolean,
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
    check('users_locale_check', sql`${t.locale} in ('en', 'bg')`),
  ],
);

/**
 * The rider's phone: its Ed25519 public key signs the ticket QR frames. One
 * per rider; signing in on a new phone replaces it, and tickets activated
 * after that are issued to the new key.
 */
export const devices = pgTable('devices', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  /** 32 bytes, base64url. */
  publicKey: text('public_key').notNull(),
  createdAt: createdAt(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

/** Raw bytes (a JPEG). */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

/**
 * The rider's saved places: Home, School and Gym at most once each, and
 * their own. Shown as shortcuts on Plan; deleted with the account.
 */
export const savedPlaces = pgTable(
  'saved_places',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** home, school, gym or other. */
    kind: text('kind').notNull(),
    /** The rider's label; for home, school and gym the app shows its own word. */
    name: text('name').notNull(),
    /** Street and area, as place search or the map pin gave it. */
    address: text('address').notNull().default(''),
    lat: doublePrecision('lat').notNull(),
    lon: doublePrecision('lon').notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('saved_places_kind_check', sql`${t.kind} in ('home', 'school', 'gym', 'other')`),
    index('saved_places_user_idx').on(t.userId),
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
 * The rider's favourite lines, by the timetable's line id (`1:TASRUD_2`).
 * Shown on top of Schedule; deleted with the account.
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

/** The rider's favourite stops, by the timetable's stop id (`1:1000`). */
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

// ── sales module ────────────────────────────────────────────────────────────

/**
 * The ticket types (project-scope.md, section 6.1). Prices are placeholders
 * until the operator confirms the fares; the sales module adds missing rows
 * at start-up and never overwrites a price set here.
 */
export const ticketProducts = pgTable(
  'ticket_products',
  {
    code: text('code').primaryKey(),
    durationMinutes: integer('duration_minutes').notNull(),
    priceCents: integer('price_cents').notNull(),
    /** Can be bought for up to 8 riders at once. Week and month passes can't. */
    groupAllowed: boolean('group_allowed').notNull(),
    shareable: boolean('shareable').notNull(),
    sortOrder: integer('sort_order').notNull(),
    active: boolean('active').notNull().default(true),
  },
  (t) => [
    check('ticket_products_duration_check', sql`${t.durationMinutes} > 0`),
    check('ticket_products_price_check', sql`${t.priceCents} >= 0`),
  ],
);

/** One purchase: a ticket type for 1 to 8 riders, paid once. */
export const orders = pgTable(
  'orders',
  {
    id: id(),
    /**
     * Null once the rider deletes the account: the payment record stays,
     * without anyone's name on it, and tickets friends claimed stay valid.
     */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    productCode: text('product_code')
      .notNull()
      .references(() => ticketProducts.code),
    riders: integer('riders').notNull(),
    unitPriceCents: integer('unit_price_cents').notNull(),
    totalCents: integer('total_cents').notNull(),
    activateNow: boolean('activate_now').notNull(),
    /** pending while the payment runs, then paid or declined. */
    status: text('status').notNull(),
    /** The client's key: a retry with the same key never charges twice. */
    idempotencyKey: text('idempotency_key').notNull(),
    paymentProvider: text('payment_provider').notNull(),
    paymentReference: text('payment_reference'),
    /** What the receipt shows, such as "Test card ·· 4242". */
    paymentLabel: text('payment_label'),
    createdAt: createdAt(),
    paidAt: timestamp('paid_at', { withTimezone: true }),
  },
  (t) => [
    unique('orders_user_idempotency_key').on(t.userId, t.idempotencyKey),
    index('orders_user_id').on(t.userId, t.createdAt),
    check('orders_riders_check', sql`${t.riders} between 1 and 8`),
    check('orders_status_check', sql`${t.status} in ('pending', 'paid', 'declined')`),
  ],
);

/**
 * The rider's chosen default way to pay, picked first at checkout. Only the
 * choice is kept: cards themselves stay with the payment provider.
 */
export const paymentPreferences = pgTable('payment_preferences', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  defaultMethod: text('default_method').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// ── tickets module ──────────────────────────────────────────────────────────

/**
 * One rider's ticket. Ready until activated (or 12 months after purchase),
 * then active until `valid_until`. Tickets bought together share a group.
 */
export const tickets = pgTable(
  'tickets',
  {
    id: id(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** The order that bought it; also the group of tickets bought together. */
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id),
    productCode: text('product_code').notNull(),
    durationMinutes: integer('duration_minutes').notNull(),
    /** A week or month pass: one runs at a time per rider. */
    personal: boolean('personal').notNull(),
    /**
     * Started for someone riding with the owner, not for the owner's own ride:
     * it doesn't stop the owner starting another ticket.
     */
    forCompanion: boolean('for_companion').notNull().default(false),
    createdAt: createdAt(),
    /** An unactivated ticket expires then. */
    readyUntil: timestamp('ready_until', { withTimezone: true }).notNull(),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    /** The share holding this ticket while a friend can claim it. */
    transferId: uuid('transfer_id').references(() => transfers.id, { onDelete: 'set null' }),
    /** Until then the ticket waits for the friend; after it, it is the owner's again. */
    sharedUntil: timestamp('shared_until', { withTimezone: true }),
  },
  (t) => [
    index('tickets_owner_id').on(t.ownerId, t.createdAt),
    index('tickets_order_id').on(t.orderId),
    index('tickets_transfer_id').on(t.transferId),
    check('tickets_activation_check', sql`(${t.activatedAt} is null) = (${t.validUntil} is null)`),
    check('tickets_shared_check', sql`(${t.transferId} is null) = (${t.sharedUntil} is null)`),
  ],
);

/**
 * Ready tickets a rider shared with a friend (scope 6.2): claimed once with
 * a short code, QR or link, within 24 hours, and revocable until then. The
 * code itself is never stored, only its hash.
 */
export const transfers = pgTable(
  'transfers',
  {
    id: id(),
    senderId: uuid('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** The sender's purchase the tickets came from. */
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id),
    /** SHA-256 of the claim code, hex. */
    codeHash: text('code_hash').notNull().unique(),
    productCode: text('product_code').notNull(),
    ticketCount: integer('ticket_count').notNull(),
    createdAt: createdAt(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    claimedBy: uuid('claimed_by').references(() => users.id, { onDelete: 'set null' }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('transfers_sender_id').on(t.senderId, t.createdAt),
    check('transfers_count_check', sql`${t.ticketCount} between 1 and 8`),
  ],
);

// ── signing module ──────────────────────────────────────────────────────────

/**
 * Every key that has signed ticket credentials, so the operator's checking
 * tools can verify any credential still running. The private keys never
 * leave the API's environment.
 */
export const signingKeys = pgTable('signing_keys', {
  /** The first 8 bytes of the SHA-256 of the public key, hex. */
  keyId: text('key_id').primaryKey(),
  /** 32 bytes, base64url. */
  publicKey: text('public_key').notNull(),
  createdAt: createdAt(),
});
