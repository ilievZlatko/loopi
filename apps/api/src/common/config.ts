import { z } from 'zod';

const csv = z
  .string()
  .optional()
  .transform((value) =>
    (value ?? '')
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean),
  );

/** The API's settings, read from the environment once at start-up. */
export const configSchema = z.object({
  LOOPI_HTTP_ADDR: z.string().default('127.0.0.1:8080'),
  LOOPI_DATABASE_URL: z.string().min(1),
  /** Signs access tokens and reset codes. At least 32 bytes. */
  LOOPI_AUTH_SECRET: z
    .string()
    .optional()
    .refine((value) => !value || Buffer.byteLength(value) >= 32, {
      message: 'must be at least 32 bytes',
    }),
  /**
   * Signs ticket credentials: an Ed25519 seed, 32 bytes in base64 or
   * base64url. Kept outside the repository.
   */
  LOOPI_TICKET_SIGNING_KEY: z
    .string()
    .optional()
    .refine((value) => !value || Buffer.from(value, 'base64url').length === 32, {
      message: 'must be 32 bytes in base64',
    }),
  LOOPI_GOOGLE_CLIENT_IDS: csv,
  LOOPI_APPLE_CLIENT_IDS: csv,
  /** host:port of an SMTP server. Mailpit locally. */
  LOOPI_SMTP_ADDR: z.string().optional(),
  LOOPI_MAIL_FROM: z.string().default('Loopi <no-reply@loopi.localhost>'),
  /** OpenTripPlanner's GTFS GraphQL endpoint (`pnpm routing`). */
  LOOPI_OTP_URL: z.string().url().default('http://127.0.0.1:8180/otp/gtfs/v1'),
  /** A Photon server for place search. The public one is fair use only. */
  LOOPI_PHOTON_URL: z.string().url().default('https://photon.komoot.io'),
});

export type Config = z.infer<typeof configSchema>;

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid configuration: ${problems}`);
  }
  return result.data;
}

export const CONFIG = Symbol('CONFIG');
