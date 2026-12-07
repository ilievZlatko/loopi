import { hash, verify } from '@node-rs/argon2';

/** argon2id with OWASP's minimum: 19 MiB, 2 passes, 1 thread. */
const argon2Options = {
  algorithm: 2 /* Algorithm.Argon2id */,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
} as const;

export const minPasswordLength = 8;
export const maxPasswordLength = 128;
export const maxEmailLength = 254;

export function hashPassword(password: string): Promise<string> {
  return hash(password, argon2Options);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password);
  } catch {
    return false;
  }
}

/** Lower-cases and trims an email; undefined when it isn't one. */
export function normaliseEmail(raw: string): string | undefined {
  const email = raw.trim().toLowerCase();
  if (!email || email.length > maxEmailLength) return undefined;
  return /^[^@\s]+@[^@\s]+\.[^@\s.]+$/.test(email) ? email : undefined;
}

/** 8 to 128 characters and not only spaces. Used exactly as typed. */
export function passwordIsStrongEnough(password: string): boolean {
  const length = [...password].length;
  return length >= minPasswordLength && length <= maxPasswordLength && password.trim() !== '';
}
