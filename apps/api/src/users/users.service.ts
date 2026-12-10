import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { devices, userPhotos, users } from '../database/schema';
import { Locale, Role, type UserDto } from './user.dto';

export type User = typeof users.$inferSelect;

export class EmailTakenError extends Error {
  constructor() {
    super('email already has an account');
  }
}

const uniqueViolation = '23505';

/** Owns the `users` table. Other modules go through this service. */
@Injectable()
export class UsersService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async get(id: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.email, email));
    return user;
  }

  /** Creates a user with an email. Refuses an email that already has one. */
  async createWithEmail(email: string, displayName: string | null, locale: Locale): Promise<User> {
    const now = this.clock.now();
    try {
      const [user] = await this.db
        .insert(users)
        .values({ email, displayName, locale, createdAt: now, updatedAt: now })
        .returning();
      return user!;
    } catch (error) {
      if (pgCode(error) === uniqueViolation) throw new EmailTakenError();
      throw error;
    }
  }

  async createWithoutEmail(displayName: string | null, locale: Locale): Promise<User> {
    const now = this.clock.now();
    const [user] = await this.db
      .insert(users)
      .values({ displayName, locale, createdAt: now, updatedAt: now })
      .returning();
    return user!;
  }

  /** The user with this email, created when there is none. */
  async findOrCreateByEmail(
    email: string,
    displayName: string | null,
    locale: Locale,
  ): Promise<{ user: User; created: boolean }> {
    const existing = await this.findByEmail(email);
    if (existing) return { user: existing, created: false };
    try {
      return { user: await this.createWithEmail(email, displayName, locale), created: true };
    } catch (error) {
      // A simultaneous sign-in created it first.
      if (!(error instanceof EmailTakenError)) throw error;
      const user = await this.findByEmail(email);
      if (!user) throw error;
      return { user, created: false };
    }
  }

  /** Changes the name or language; fields left undefined stay as they are. */
  async update(
    id: string,
    change: { displayName?: string | null; locale?: Locale },
  ): Promise<User | undefined> {
    const set: Partial<typeof users.$inferInsert> = { updatedAt: this.clock.now() };
    if (change.displayName !== undefined) set.displayName = change.displayName;
    if (change.locale !== undefined) set.locale = change.locale;
    const [user] = await this.db.update(users).set(set).where(eq(users.id, id)).returning();
    return user;
  }

  /**
   * Deletes the account. Sign-in methods, sessions, the phone key, tickets
   * and pending shares go with it (the tables cascade); orders stay as
   * anonymous payment records, so tickets friends claimed stay valid.
   */
  async delete(id: string): Promise<void> {
    await this.db.delete(users).where(eq(users.id, id));
  }

  /** Saves the rider's photo, replacing an earlier one. */
  async setPhoto(userId: string, image: Buffer, contentType: string): Promise<User | undefined> {
    const now = this.clock.now();
    return this.db.transaction(async (tx) => {
      const [user] = await tx
        .update(users)
        .set({ photoUpdatedAt: now, updatedAt: now })
        .where(eq(users.id, userId))
        .returning();
      if (!user) return undefined;
      await tx
        .insert(userPhotos)
        .values({ userId, image, contentType, updatedAt: now })
        .onConflictDoUpdate({
          target: userPhotos.userId,
          set: { image, contentType, updatedAt: now },
        });
      return user;
    });
  }

  /** The rider's photo, or undefined without one. */
  async photo(userId: string): Promise<{ image: Buffer; contentType: string } | undefined> {
    const [photo] = await this.db
      .select({ image: userPhotos.image, contentType: userPhotos.contentType })
      .from(userPhotos)
      .where(eq(userPhotos.userId, userId));
    return photo;
  }

  /** Removes the rider's photo; the avatar goes back to initials. */
  async removePhoto(userId: string): Promise<User | undefined> {
    const now = this.clock.now();
    return this.db.transaction(async (tx) => {
      await tx.delete(userPhotos).where(eq(userPhotos.userId, userId));
      const [user] = await tx
        .update(users)
        .set({ photoUpdatedAt: null, updatedAt: now })
        .where(eq(users.id, userId))
        .returning();
      return user;
    });
  }

  /** Records the rider's phone key, replacing an earlier phone's. */
  async setDevice(userId: string, publicKey: string): Promise<void> {
    const now = this.clock.now();
    await this.db
      .insert(devices)
      .values({ userId, publicKey, createdAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: devices.userId, set: { publicKey, updatedAt: now } });
  }

  /** The rider's phone key, base64url; undefined before the app has sent one. */
  async devicePublicKey(userId: string): Promise<string | undefined> {
    const [device] = await this.db
      .select({ publicKey: devices.publicKey })
      .from(devices)
      .where(eq(devices.userId, userId));
    return device?.publicKey;
  }

  static toDto(user: User): UserDto {
    return {
      id: user.id,
      email: user.email,
      display_name: user.displayName,
      role: user.role as Role,
      locale: user.locale as Locale,
      created_at: user.createdAt,
      photo_updated_at: user.photoUpdatedAt,
    };
  }
}

function pgCode(error: unknown): string | undefined {
  let current: unknown = error;
  while (current && typeof current === 'object') {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string') return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}
