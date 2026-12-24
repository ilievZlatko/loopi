import { randomBytes } from 'node:crypto';

import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';

import { AppModule } from '../src/app.module';
import { ID_TOKEN_VERIFIERS, type IdTokenVerifiers } from '../src/auth/id-token.verifier';
import { ProfilePhotos } from '../src/auth/profile-photos';
import { Clock, FakeClock } from '../src/common/clock';
import { loadConfig } from '../src/common/config';
import { setUpApp } from '../src/common/setup';
import { createPool, runMigrations } from '../src/database/database';
import { serveApiDocs } from '../src/openapi-document';
import { TripPlanner } from '../src/journeys/trip-planner';
import { LIVE_FEEDS } from '../src/live/live-feed';
import { Mailer, MemoryMailer } from '../src/mail/mailer';
import { Geocoder } from '../src/places/geocoder';
import { FakeGeocoder, FakeLiveFeed, FakeProfilePhotos, FakeTripPlanner } from './fakes';

/**
 * Database tests run against the Docker PostgreSQL from `make services` (or the CI
 * service). Each test file gets its own throwaway database. Without
 * LOOPI_TEST_DATABASE_URL they are skipped.
 */
export const testDatabaseUrl = process.env.LOOPI_TEST_DATABASE_URL;
export const describeWithDatabase = testDatabaseUrl ? describe : describe.skip;

export interface TestApp {
  app: INestApplication;
  clock: FakeClock;
  mailer: MemoryMailer;
  planner: FakeTripPlanner;
  geocoder: FakeGeocoder;
  live: FakeLiveFeed;
  photos: FakeProfilePhotos;
  close(): Promise<void>;
}

export interface TestAppOptions {
  /** Serve Swagger UI at /docs, as `LOOPI_API_DOCS=on` does. */
  apiDocs?: boolean;
  /** What OpenTripPlanner has to show for the delays. */
  feedToken?: string;
}

export async function createTestApp(
  verifiers: IdTokenVerifiers = {},
  options: TestAppOptions = {},
): Promise<TestApp> {
  const adminUrl = new URL(testDatabaseUrl!);
  const name = `loopi_test_${randomBytes(6).toString('hex')}`;
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const pool = createPool(url.toString());
  await runMigrations(pool);
  await pool.end();

  const clock = new FakeClock();
  const mailer = new MemoryMailer();
  // Never the real OpenTripPlanner, Photon or city feed: tests set what these answer.
  const planner = new FakeTripPlanner();
  const geocoder = new FakeGeocoder();
  const live = new FakeLiveFeed();
  const photos = new FakeProfilePhotos();
  const config = loadConfig({
    LOOPI_DATABASE_URL: url.toString(),
    LOOPI_AUTH_SECRET: randomBytes(32).toString('hex'),
    LOOPI_LIVE: 'off',
    LOOPI_FEED_TOKEN: options.feedToken,
  });
  const moduleRef = await Test.createTestingModule({ imports: [AppModule.forRoot(config)] })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(Mailer)
    .useValue(mailer)
    .overrideProvider(ID_TOKEN_VERIFIERS)
    .useValue(verifiers)
    .overrideProvider(TripPlanner)
    .useValue(planner)
    .overrideProvider(Geocoder)
    .useValue(geocoder)
    .overrideProvider(LIVE_FEEDS)
    .useValue([live])
    .overrideProvider(ProfilePhotos)
    .useValue(photos)
    .compile();
  const app = moduleRef.createNestApplication({ logger: false });
  setUpApp(app);
  if (options.apiDocs) serveApiDocs(app);
  await app.init();

  return {
    app,
    clock,
    mailer,
    planner,
    geocoder,
    live,
    photos,
    async close() {
      await app.close();
      const cleanup = new Client({ connectionString: adminUrl.toString() });
      await cleanup.connect();
      await cleanup.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await cleanup.end();
    },
  };
}
