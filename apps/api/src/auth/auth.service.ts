import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

import { HttpStatus, Inject, Injectable } from '@nestjs/common';

import {
  AuthKeys,
  newRefreshToken,
  hashRefreshToken,
  TokensService,
} from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Mailer } from '../mail/mailer';
import { Locale } from '../users/user.dto';
import { EmailTakenError, type User, UsersService } from '../users/users.service';
import type { OAuthProvider, SessionDto } from './auth.dto';
import { AuthStore } from './auth.store';
import { ID_TOKEN_VERIFIERS, type IdTokenVerifiers, TokenInvalidError } from './id-token.verifier';
import { ProfilePhotos } from './profile-photos';
import { hashPassword, normaliseEmail, passwordIsStrongEnough, verifyPassword } from './passwords';
import { resetEmail } from './reset-email';

const minute = 60 * 1000;

/** The auth rules; tests change them through the constructor. */
export const authRules = {
  refreshTtlMs: 30 * 24 * 60 * minute,
  /** How long a used refresh token can ask again for an answer that got lost. */
  lostAnswerMs: 24 * 60 * minute,
  /** Wrong passwords in a row before the account locks. */
  maxPasswordFailures: 10,
  lockForMs: 15 * minute,
  resetTtlMs: 15 * minute,
  /** Shortest time between two reset emails to one account. */
  resetEveryMs: minute,
  maxResetAttempts: 5,
};

const errors = {
  invalidEmail: () => ApiError.invalidRequest('Enter a valid email address.'),
  weakPassword: () =>
    new ApiError(HttpStatus.BAD_REQUEST, 'weak_password', 'Use 8 to 128 characters.'),
  emailTaken: () =>
    new ApiError(HttpStatus.CONFLICT, 'email_taken', 'This email already has an account.'),
  invalidCredentials: () =>
    new ApiError(HttpStatus.UNAUTHORIZED, 'invalid_credentials', 'The email or password is wrong.'),
  tokenInvalid: () => new ApiError(HttpStatus.UNAUTHORIZED, 'token_invalid', 'Sign in again.'),
  providerDisabled: () =>
    new ApiError(HttpStatus.NOT_FOUND, 'provider_disabled', 'This sign-in method is not set up.'),
  mailUnavailable: () =>
    new ApiError(HttpStatus.SERVICE_UNAVAILABLE, 'mail_unavailable', "We can't send emails now."),
  codeInvalid: () =>
    new ApiError(HttpStatus.BAD_REQUEST, 'code_invalid', 'The code is wrong or has expired.'),
};

@Injectable()
export class AuthService {
  private readonly resetKey: Buffer;
  /** Checked when an email has no account, so a login takes as long. */
  private readonly dummyHash: Promise<string>;

  constructor(
    private readonly store: AuthStore,
    private readonly users: UsersService,
    private readonly tokens: TokensService,
    private readonly clock: Clock,
    private readonly mailer: Mailer,
    @Inject(ID_TOKEN_VERIFIERS) private readonly verifiers: IdTokenVerifiers,
    keys: AuthKeys,
    private readonly photos: ProfilePhotos,
  ) {
    this.resetKey = keys.derive('password reset code');
    this.dummyHash = hashPassword(randomUUID());
  }

  providerEnabled(provider: OAuthProvider): boolean {
    return this.verifiers[provider] !== undefined;
  }

  async register(input: {
    email: string;
    password: string;
    displayName?: string;
    locale?: Locale;
  }): Promise<SessionDto> {
    const email = normaliseEmail(input.email);
    if (!email) throw errors.invalidEmail();
    if (!passwordIsStrongEnough(input.password)) throw errors.weakPassword();
    if (await this.store.findIdentity('email', email)) throw errors.emailTaken();

    const passwordHash = await hashPassword(input.password);
    let user: User;
    try {
      // Refuses an email that has an account, also one made with Google or
      // Apple, and settles two sign-ups at once.
      user = await this.users.createWithEmail(
        email,
        input.displayName || null,
        input.locale ?? Locale.En,
      );
    } catch (error) {
      if (error instanceof EmailTakenError) throw errors.emailTaken();
      throw error;
    }
    const now = this.clock.now();
    await this.store.insertEmailSignIn(user.id, email, passwordHash, now);
    return this.startSession(user, true, randomUUID());
  }

  /** A wrong password and an unknown email fail the same way. */
  async login(rawEmail: string, password: string): Promise<SessionDto> {
    const email = normaliseEmail(rawEmail);
    if (!email) throw errors.invalidEmail();
    const userId = await this.store.findIdentity('email', email);
    const credential = userId ? await this.store.findPassword(userId) : undefined;
    if (!credential) {
      await verifyPassword(password, await this.dummyHash);
      throw errors.invalidCredentials();
    }

    const now = this.clock.now();
    if (credential.lockedUntil && now < credential.lockedUntil) {
      throw ApiError.rateLimited(
        (credential.lockedUntil.getTime() - now.getTime()) / 1000,
        'Too many wrong passwords. Try again later.',
      );
    }
    if (!(await verifyPassword(password, credential.passwordHash))) {
      let failures = credential.failedAttempts + 1;
      let lock: Date | null = null;
      if (failures >= authRules.maxPasswordFailures) {
        failures = 0;
        lock = new Date(now.getTime() + authRules.lockForMs);
      }
      await this.store.setPasswordFailures(credential.userId, failures, lock, now);
      throw errors.invalidCredentials();
    }
    if (credential.failedAttempts > 0 || credential.lockedUntil) {
      await this.store.setPasswordFailures(credential.userId, 0, null, now);
    }
    const user = await this.users.get(credential.userId);
    if (!user) throw errors.invalidCredentials();
    return this.startSession(user, false, randomUUID());
  }

  /**
   * Emails a 6-digit code for a new password when the email signs in with a
   * password. Unknown emails get the same answer. A new request replaces the
   * old code; at most one email a minute.
   */
  async requestPasswordReset(rawEmail: string): Promise<void> {
    const email = normaliseEmail(rawEmail);
    if (!email) throw errors.invalidEmail();
    // The same for every email, so it doesn't tell who has an account.
    if (!this.mailer.isOn) throw errors.mailUnavailable();
    const userId = await this.store.findIdentity('email', email);
    if (!userId) return;
    const now = this.clock.now();
    const previous = await this.store.findPasswordReset(userId);
    if (previous && now.getTime() - previous.createdAt.getTime() < authRules.resetEveryMs) return;
    const user = await this.users.get(userId);
    if (!user) return;

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await this.store.upsertPasswordReset({
      userId,
      codeHash: this.hashResetCode(userId, code),
      createdAt: now,
      expiresAt: new Date(now.getTime() + authRules.resetTtlMs),
    });
    await this.mailer.send(
      resetEmail(email, user.locale as Locale, code, authRules.resetTtlMs / minute),
    );
  }

  /**
   * Sets a new password with an emailed code and signs the user in. Other
   * sessions end and a lock is lifted. Every failure is `code_invalid`; too
   * many wrong tries use the code up.
   */
  async resetPassword(rawEmail: string, code: string, password: string): Promise<SessionDto> {
    const email = normaliseEmail(rawEmail);
    if (!email) throw errors.invalidEmail();
    if (!passwordIsStrongEnough(password)) throw errors.weakPassword();
    const userId = await this.store.findIdentity('email', email);
    if (!userId) throw errors.codeInvalid();
    const reset = await this.store.findPasswordReset(userId);
    if (!reset) throw errors.codeInvalid();

    const now = this.clock.now();
    if (now >= reset.expiresAt) {
      await this.store.deletePasswordReset(userId);
      throw errors.codeInvalid();
    }
    // Count the try before checking, so simultaneous guesses can't get past
    // the limit.
    const tries = await this.store.countPasswordResetAttempt(userId);
    if (tries === undefined) throw errors.codeInvalid();
    if (tries > authRules.maxResetAttempts) {
      await this.store.deletePasswordReset(userId);
      throw errors.codeInvalid();
    }
    const expected = Buffer.from(reset.codeHash, 'hex');
    const given = Buffer.from(this.hashResetCode(userId, code), 'hex');
    if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
      if (tries === authRules.maxResetAttempts) await this.store.deletePasswordReset(userId);
      throw errors.codeInvalid();
    }

    const passwordHash = await hashPassword(password);
    await this.store.completePasswordReset(userId, passwordHash, now);
    const user = await this.users.get(userId);
    if (!user) throw errors.codeInvalid();
    return this.startSession(user, false, randomUUID());
  }

  /** Signs in with a Google or Apple ID token. A verified email joins its account. */
  async signInWithProvider(
    provider: OAuthProvider,
    input: { idToken: string; nonce?: string; displayName?: string; locale?: Locale },
  ): Promise<SessionDto> {
    const verifier = this.verifiers[provider];
    if (!verifier) throw errors.providerDisabled();
    let identity;
    try {
      identity = await verifier.verify(input.idToken, input.nonce, this.clock.now());
    } catch (error) {
      if (error instanceof TokenInvalidError) throw errors.tokenInvalid();
      throw error;
    }
    const name = identity.name ?? (input.displayName || null);
    const locale = input.locale ?? Locale.En;

    const linkedId = await this.store.findIdentity(provider, identity.subject);
    if (linkedId) {
      const user = await this.users.get(linkedId);
      if (!user) throw errors.tokenInvalid();
      return this.startSession(user, false, randomUUID());
    }

    let user: User;
    let isNew: boolean;
    const email =
      identity.emailVerified && identity.email ? normaliseEmail(identity.email) : undefined;
    if (email) {
      ({ user, created: isNew } = await this.users.findOrCreateByEmail(email, name, locale));
    } else {
      user = await this.users.createWithoutEmail(name, locale);
      isNew = true;
    }
    await this.store.insertIdentity(user.id, provider, identity.subject, this.clock.now());
    // A simultaneous first sign-in may have linked the identity first.
    const winner = await this.store.findIdentity(provider, identity.subject);
    if (winner && winner !== user.id) {
      const linked = await this.users.get(winner);
      if (!linked) throw errors.tokenInvalid();
      return this.startSession(linked, false, randomUUID());
    }
    user = await this.fillProfile(user, name, identity.picture);
    return this.startSession(user, isNew, randomUUID());
  }

  /**
   * The first time a Google or Apple identity joins an account, fills in
   * what the account lacks: the name, and Google's photo. Never replaces
   * what the rider set, and a photo that fails to load is just skipped.
   */
  private async fillProfile(user: User, name: string | null, picture?: string): Promise<User> {
    let filled = user;
    if (!filled.displayName && name) {
      filled = (await this.users.update(filled.id, { displayName: name })) ?? filled;
    }
    if (!filled.photoUpdatedAt && picture) {
      const photo = await this.photos.fetch(picture);
      if (photo) {
        filled = (await this.users.setPhoto(filled.id, photo.image, photo.contentType)) ?? filled;
      }
    }
    return filled;
  }

  /**
   * A refresh token works once. Again only when the answer got lost on the way,
   * so nobody has used the token that was in it. Anything else means that two
   * have the session, and ends it.
   */
  async refresh(token: string): Promise<SessionDto> {
    const now = this.clock.now();
    const stored = await this.store.findRefreshToken(hashRefreshToken(token));
    if (!stored || now >= stored.expiresAt) throw errors.tokenInvalid();
    if (!(await this.store.useRefreshToken(stored.id, now))) {
      const usedAfter = new Date(now.getTime() - authRules.lostAnswerMs);
      if (!(await this.store.takeBackUnseen(stored, usedAfter, now))) {
        await this.store.revokeRefreshFamily(stored.familyId, now);
        throw errors.tokenInvalid();
      }
    }
    const user = await this.users.get(stored.userId);
    if (!user) throw errors.tokenInvalid();
    return this.startSession(user, false, stored.familyId);
  }

  /** Ends the session the token belongs to. Unknown tokens are ignored. */
  async logout(token: string): Promise<void> {
    const stored = await this.store.findRefreshToken(hashRefreshToken(token));
    if (stored) await this.store.revokeRefreshFamily(stored.familyId, this.clock.now());
  }

  private async startSession(user: User, isNew: boolean, familyId: string): Promise<SessionDto> {
    const now = this.clock.now();
    const access = await this.tokens.issueAccessToken({ userId: user.id, role: user.role }, now);
    const refresh = newRefreshToken();
    const refreshExpiresAt = new Date(now.getTime() + authRules.refreshTtlMs);
    await this.store.insertRefreshToken({
      userId: user.id,
      familyId,
      tokenHash: refresh.hash,
      createdAt: now,
      expiresAt: refreshExpiresAt,
    });
    return {
      access_token: access.token,
      access_token_expires_at: access.expiresAt,
      refresh_token: refresh.token,
      refresh_token_expires_at: refreshExpiresAt,
      user: UsersService.toDto(user),
      is_new_user: isNew,
    };
  }

  /** Keyed to the account, so equal codes for two accounts don't match. */
  private hashResetCode(userId: string, code: string): string {
    return createHmac('sha256', this.resetKey)
      .update(userId)
      .update(':')
      .update(code)
      .digest('hex');
  }
}
