import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gte, inArray, isNull, sql } from 'drizzle-orm';

import { DATABASE, type Database } from '../database/database';
import {
  authIdentities,
  passwordCredentials,
  passwordResets,
  refreshTokens,
} from '../database/schema';

export type IdentityProvider = 'email' | 'google' | 'apple';
export type PasswordCredential = typeof passwordCredentials.$inferSelect;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type PasswordReset = typeof passwordResets.$inferSelect;

/** The auth module's tables. */
@Injectable()
export class AuthStore {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async findIdentity(provider: IdentityProvider, subject: string): Promise<string | undefined> {
    const [row] = await this.db
      .select({ userId: authIdentities.userId })
      .from(authIdentities)
      .where(and(eq(authIdentities.provider, provider), eq(authIdentities.subject, subject)));
    return row?.userId;
  }

  /** Links a sign-in method; does nothing when it is already linked. */
  async insertIdentity(userId: string, provider: IdentityProvider, subject: string, at: Date) {
    await this.db
      .insert(authIdentities)
      .values({ userId, provider, subject, createdAt: at })
      .onConflictDoNothing();
  }

  async findPassword(userId: string): Promise<PasswordCredential | undefined> {
    const [row] = await this.db
      .select()
      .from(passwordCredentials)
      .where(eq(passwordCredentials.userId, userId));
    return row;
  }

  async setPasswordFailures(
    userId: string,
    failedAttempts: number,
    lockedUntil: Date | null,
    at: Date,
  ) {
    await this.db
      .update(passwordCredentials)
      .set({ failedAttempts, lockedUntil, updatedAt: at })
      .where(eq(passwordCredentials.userId, userId));
  }

  async insertRefreshToken(token: Omit<RefreshToken, 'id' | 'usedAt' | 'revokedAt'>) {
    await this.db.insert(refreshTokens).values(token);
  }

  async findRefreshToken(tokenHash: string): Promise<RefreshToken | undefined> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash));
    return row;
  }

  /** Uses a token up. False when it was used or revoked already. */
  async useRefreshToken(id: string, at: Date): Promise<boolean> {
    const rows = await this.db
      .update(refreshTokens)
      .set({ usedAt: at, revokedAt: at })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revokedAt)))
      .returning({ id: refreshTokens.id });
    return rows.length === 1;
  }

  /**
   * Takes back the tokens given for a used one that the app never got: nobody
   * has used them, and the session hasn't ended. False when there are none.
   */
  async takeBackUnseen(
    token: Pick<RefreshToken, 'id' | 'familyId'>,
    usedAfter: Date,
    at: Date,
  ): Promise<boolean> {
    return this.db.transaction(async (tx) => {
      // Ids are UUIDv7: they grow with time.
      const [used, ...newer] = await tx
        .select()
        .from(refreshTokens)
        .where(and(eq(refreshTokens.familyId, token.familyId), gte(refreshTokens.id, token.id)))
        .orderBy(asc(refreshTokens.id))
        .for('update');
      if (!used?.usedAt || used.usedAt < usedAfter) return false;
      if (newer.some((t) => t.usedAt) || !newer.some((t) => !t.revokedAt)) return false;
      await tx
        .update(refreshTokens)
        .set({ revokedAt: at })
        .where(
          inArray(
            refreshTokens.id,
            newer.map((t) => t.id),
          ),
        );
      return true;
    });
  }

  async revokeRefreshFamily(familyId: string, at: Date) {
    await this.db
      .update(refreshTokens)
      .set({ revokedAt: at })
      .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
  }

  async findPasswordReset(userId: string): Promise<PasswordReset | undefined> {
    const [row] = await this.db
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.userId, userId));
    return row;
  }

  /** Stores a new code, replacing an older one. */
  async upsertPasswordReset(reset: Omit<PasswordReset, 'attempts'>) {
    await this.db
      .insert(passwordResets)
      .values({ ...reset, attempts: 0 })
      .onConflictDoUpdate({
        target: passwordResets.userId,
        set: {
          codeHash: reset.codeHash,
          attempts: 0,
          createdAt: reset.createdAt,
          expiresAt: reset.expiresAt,
        },
      });
  }

  /** Counts one try and returns the tries so far; undefined without a code. */
  async countPasswordResetAttempt(userId: string): Promise<number | undefined> {
    const [row] = await this.db
      .update(passwordResets)
      .set({ attempts: sql`${passwordResets.attempts} + 1` })
      .where(eq(passwordResets.userId, userId))
      .returning({ attempts: passwordResets.attempts });
    return row?.attempts;
  }

  /** Adds email sign-in to a new account: the identity and its password, together. */
  async insertEmailSignIn(userId: string, email: string, passwordHash: string, at: Date) {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(authIdentities)
        .values({ userId, provider: 'email', subject: email, createdAt: at })
        .onConflictDoNothing();
      await tx
        .insert(passwordCredentials)
        .values({ userId, passwordHash, createdAt: at, updatedAt: at });
    });
  }

  /**
   * Finishes a password reset in one step: uses up the code, sets the new
   * password (clearing wrong tries and a lock) and signs out every device.
   */
  async completePasswordReset(userId: string, passwordHash: string, at: Date) {
    await this.db.transaction(async (tx) => {
      await tx.delete(passwordResets).where(eq(passwordResets.userId, userId));
      await tx
        .insert(passwordCredentials)
        .values({ userId, passwordHash, createdAt: at, updatedAt: at })
        .onConflictDoUpdate({
          target: passwordCredentials.userId,
          set: { passwordHash, failedAttempts: 0, lockedUntil: null, updatedAt: at },
        });
      await tx
        .update(refreshTokens)
        .set({ revokedAt: at })
        .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
    });
  }

  async deletePasswordReset(userId: string) {
    await this.db.delete(passwordResets).where(eq(passwordResets.userId, userId));
  }
}
