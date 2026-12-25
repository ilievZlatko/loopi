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
  LOOPI_GOOGLE_CLIENT_IDS: csv,
  LOOPI_APPLE_CLIENT_IDS: csv,
  /** host:port of an SMTP server. Mailpit locally. */
  LOOPI_SMTP_ADDR: z.string().optional(),
  LOOPI_MAIL_FROM: z.string().default('Loopi <no-reply@loopi.localhost>'),
  /** OpenTripPlanner's GTFS GraphQL endpoint (`pnpm routing`). */
  LOOPI_OTP_URL: z.string().url().default('http://127.0.0.1:8180/otp/gtfs/v1'),
  /** A Photon server for place search. The public one is fair use only. */
  LOOPI_PHOTON_URL: z.string().url().default('https://photon.komoot.io'),
  /**
   * Reading the cities' live feeds. With `off` every time is the timetable's.
   */
  LOOPI_LIVE: z.enum(['on', 'off']).default('on'),
  /**
   * What OpenTripPlanner shows to read the delays from us. Without one, only a
   * request from this machine gets them.
   */
  LOOPI_FEED_TOKEN: z
    .string()
    .optional()
    .refine((value) => !value || Buffer.byteLength(value) >= 32, {
      message: 'must be at least 32 bytes',
    }),
  /**
   * Where alarms about old timetables and silent live feeds go: a web address
   * that takes a POST of plain text, such as an ntfy topic. Without one they are
   * only in the log.
   */
  LOOPI_ALARM_URL: z.union([z.literal(''), z.url({ protocol: /^https?$/ })]).optional(),
  /** Interactive API docs (Swagger UI) at /docs. Turn off where the API is public. */
  LOOPI_API_DOCS: z.enum(['on', 'off']).default('on'),
  /**
   * How many proxies sit in front of the API (1 on Railway), so rate limits
   * count each rider's own address rather than the proxy's.
   */
  LOOPI_TRUSTED_PROXIES: z.coerce.number().int().min(0).default(0),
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
