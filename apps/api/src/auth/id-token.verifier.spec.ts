import { createHash } from 'node:crypto';

import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';

import { JwtIdTokenVerifier, TokenInvalidError } from './id-token.verifier';

const now = new Date('2026-12-07T10:00:00Z');

async function setUp(hashedNonce: boolean) {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const jwk = { ...(await exportJWK(publicKey)), kid: 'k1', alg: 'RS256' };
  const verifier = new JwtIdTokenVerifier(createLocalJWKSet({ keys: [jwk] }), {
    issuers: ['https://appleid.apple.com'],
    audiences: ['app.loopi'],
    hashedNonce,
  });
  const sign = (claims: Record<string, unknown>, aud = 'app.loopi') =>
    new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
      .setIssuer('https://appleid.apple.com')
      .setAudience(aud)
      .setSubject('apple-user')
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(now.getTime() / 1000) + 600)
      .sign(privateKey);
  return { verifier, sign };
}

describe('JwtIdTokenVerifier', () => {
  const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

  it('accepts a good Apple token with the hashed nonce', async () => {
    const { verifier, sign } = await setUp(true);
    const token = await sign({
      nonce: sha256('raw nonce'),
      email: 'a@b.co',
      email_verified: 'true',
    });
    await expect(verifier.verify(token, 'raw nonce', now)).resolves.toEqual({
      subject: 'apple-user',
      email: 'a@b.co',
      emailVerified: true,
      name: undefined,
    });
  });

  it('refuses a wrong nonce, audience or an expired token', async () => {
    const { verifier, sign } = await setUp(true);
    const good = await sign({ nonce: sha256('raw nonce') });
    await expect(verifier.verify(good, 'other', now)).rejects.toBeInstanceOf(TokenInvalidError);
    await expect(verifier.verify(good, undefined, now)).rejects.toBeInstanceOf(TokenInvalidError);
    const otherApp = await sign({ nonce: sha256('raw nonce') }, 'other.app');
    await expect(verifier.verify(otherApp, 'raw nonce', now)).rejects.toBeInstanceOf(
      TokenInvalidError,
    );
    const later = new Date(now.getTime() + 3600_000);
    await expect(verifier.verify(good, 'raw nonce', later)).rejects.toBeInstanceOf(
      TokenInvalidError,
    );
  });

  it('refuses a token signed with another key', async () => {
    const { verifier } = await setUp(false);
    const { sign } = await setUp(false);
    await expect(verifier.verify(await sign({}), undefined, now)).rejects.toBeInstanceOf(
      TokenInvalidError,
    );
  });
});
