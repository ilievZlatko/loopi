import { createHash, randomInt } from 'node:crypto';

/**
 * Letters and digits a friend can read out and type without mixing them up:
 * no 0/O, 1/I/L. 31 symbols, 7 of them: about 2.7 × 10¹⁰ codes.
 */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 7;

/** A new random claim code, such as `K7M2QXR`. */
export function newClaimCode(): string {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}

/**
 * A typed or scanned code as the server keys it: upper case, without spaces
 * or dashes. Undefined when it can't be a claim code.
 */
export function normalizeClaimCode(input: string): string | undefined {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  if (code.length !== CODE_LENGTH) return undefined;
  for (const c of code) if (!ALPHABET.includes(c)) return undefined;
  return code;
}

/** What the database keeps instead of the code. */
export function hashClaimCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

/** The link a friend opens to claim, and what the claim QR holds. */
export function claimLink(code: string): string {
  return `loopi://claim/${code}`;
}
