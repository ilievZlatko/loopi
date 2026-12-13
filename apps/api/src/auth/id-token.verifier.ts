import { createHash } from 'node:crypto';

import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';

import type { OAuthProvider } from './auth.dto';

export interface ProviderIdentity {
  subject: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
  /** Google's profile photo address; Apple sends none. */
  picture?: string;
}

export class TokenInvalidError extends Error {
  constructor() {
    super('ID token failed verification');
  }
}

/** Checks a Google or Apple ID token. */
export interface IdTokenVerifier {
  verify(idToken: string, nonce: string | undefined, now: Date): Promise<ProviderIdentity>;
}

export const ID_TOKEN_VERIFIERS = Symbol('ID_TOKEN_VERIFIERS');
export type IdTokenVerifiers = Partial<Record<OAuthProvider, IdTokenVerifier>>;

interface ProviderSettings {
  issuers: string[];
  audiences: string[];
  /** Apple puts the SHA-256 of the app's nonce in the token. */
  hashedNonce: boolean;
}

/** Verifies signature, issuer, audience, expiry and (for Apple) the nonce. */
export class JwtIdTokenVerifier implements IdTokenVerifier {
  constructor(
    private readonly keys: JWTVerifyGetKey,
    private readonly settings: ProviderSettings,
  ) {}

  async verify(idToken: string, nonce: string | undefined, now: Date): Promise<ProviderIdentity> {
    let payload;
    try {
      ({ payload } = await jwtVerify(idToken, this.keys, {
        issuer: this.settings.issuers,
        audience: this.settings.audiences,
        algorithms: ['RS256'],
        currentDate: now,
      }));
    } catch {
      throw new TokenInvalidError();
    }
    if (typeof payload.sub !== 'string' || !payload.sub) throw new TokenInvalidError();
    if (this.settings.hashedNonce) {
      const expected = nonce ? createHash('sha256').update(nonce).digest('hex') : undefined;
      if (!expected || payload.nonce !== expected) throw new TokenInvalidError();
    } else if (nonce !== undefined && payload.nonce !== undefined && payload.nonce !== nonce) {
      throw new TokenInvalidError();
    }
    const verified = payload.email_verified;
    return {
      subject: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      // Apple sends "true" as a string.
      emailVerified: verified === true || verified === 'true',
      name:
        typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : undefined,
      picture: typeof payload.picture === 'string' ? payload.picture : undefined,
    };
  }
}

export function googleVerifier(clientIds: string[]): IdTokenVerifier {
  return new JwtIdTokenVerifier(
    createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs')),
    {
      issuers: ['https://accounts.google.com', 'accounts.google.com'],
      audiences: clientIds,
      hashedNonce: false,
    },
  );
}

export function appleVerifier(clientIds: string[]): IdTokenVerifier {
  return new JwtIdTokenVerifier(
    createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')),
    {
      issuers: ['https://appleid.apple.com'],
      audiences: clientIds,
      hashedNonce: true,
    },
  );
}
