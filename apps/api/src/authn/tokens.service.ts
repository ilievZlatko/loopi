import { createHash, hkdfSync, randomBytes } from 'node:crypto';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { jwtVerify, SignJWT } from 'jose';

import { CONFIG, type Config } from '../common/config';

const issuer = 'loopi';
export const accessTokenTtlMs = 15 * 60 * 1000;

export interface Principal {
  userId: string;
  role: string;
}

/**
 * Keys made from `LOOPI_AUTH_SECRET`, one per purpose. Without the secret a
 * random one is used, so sessions end when the API restarts.
 */
@Injectable()
export class AuthKeys {
  private readonly secret: Buffer;

  constructor(@Inject(CONFIG) config: Config) {
    if (config.LOOPI_AUTH_SECRET) {
      this.secret = Buffer.from(config.LOOPI_AUTH_SECRET);
    } else {
      new Logger('Auth').warn(
        'LOOPI_AUTH_SECRET is not set: using a random one, so sessions end on restart.',
      );
      this.secret = randomBytes(48);
    }
  }

  derive(purpose: string): Buffer {
    return Buffer.from(hkdfSync('sha256', this.secret, Buffer.alloc(0), `loopi ${purpose}`, 32));
  }
}

/** Signs and checks access tokens (HS256 JWTs). */
@Injectable()
export class TokensService {
  private readonly key: Uint8Array;

  constructor(keys: AuthKeys) {
    this.key = new Uint8Array(keys.derive('access token'));
  }

  async issueAccessToken(
    principal: Principal,
    now: Date,
  ): Promise<{ token: string; expiresAt: Date }> {
    const expiresAt = new Date(now.getTime() + accessTokenTtlMs);
    const token = await new SignJWT({ role: principal.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(issuer)
      .setSubject(principal.userId)
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(this.key);
    return { token, expiresAt };
  }

  /** The signed-in user, or undefined for a bad or expired token. */
  async verifyAccessToken(token: string, now: Date): Promise<Principal | undefined> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        issuer,
        algorithms: ['HS256'],
        currentDate: now,
      });
      if (typeof payload.sub !== 'string' || typeof payload.role !== 'string') return undefined;
      return { userId: payload.sub, role: payload.role };
    } catch {
      return undefined;
    }
  }
}

/** A new random refresh token and the hash that is stored for it. */
export function newRefreshToken(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashRefreshToken(token) };
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
