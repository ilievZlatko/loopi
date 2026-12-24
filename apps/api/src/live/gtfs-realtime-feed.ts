import { createHash } from 'node:crypto';

import type { City, CityId } from '../cities/cities';
import {
  decodeFeed,
  type GtfsAlert,
  type GtfsEntity,
  type GtfsStopTime,
  type GtfsText,
  STOP_NO_DATA,
  STOP_SKIPPED,
  TRIP_CANCELED,
} from './gtfs-realtime';
import {
  AlertEffect,
  type LiveAlert,
  LiveFeed,
  type LiveTrip,
  type LiveVehicle,
  type Published,
} from './live-feed';
import { plainText } from './plain-text';

/** Sofia's largest is about 0.5 MB. More than this isn't a feed we can use. */
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_ID = 200;
/** Sofia's longest notice is 6,500 characters of HTML. */
const MAX_HTML = 50_000;
const MAX_TEXT = 10_000;
const MAX_LINK = 500;

export interface GtfsRealtimeUrls {
  trips: string;
  vehicles: string;
  alerts: string;
}

/**
 * A city that publishes GTFS-Realtime, with clock times for every stop still
 * ahead and the ids of the timetable we use. Sofia does.
 */
export class GtfsRealtimeFeed extends LiveFeed {
  readonly city: CityId;

  constructor(
    private readonly where: City,
    private readonly urls: GtfsRealtimeUrls,
    private readonly timeoutMs = 10_000,
  ) {
    super();
    this.city = where.id;
  }

  async trips(): Promise<Published<LiveTrip>> {
    return this.read(this.urls.trips, (entity, at) => {
      const update = entity.tripUpdate;
      const id = this.id(update?.trip.tripId);
      const lineId = this.id(update?.trip.routeId);
      if (!update || !id || !lineId) return undefined;
      return {
        id,
        lineId,
        updatedAt: toDate(update.timestamp) ?? at,
        cancelled: update.trip.scheduleRelationship === TRIP_CANCELED,
        calls: (update.stopTimeUpdate ?? []).flatMap((s) => {
          const stopId = this.id(s.stopId);
          return stopId && s.scheduleRelationship !== STOP_SKIPPED
            ? [{ stopId, at: timeOf(s) }]
            : [];
        }),
      };
    });
  }

  async vehicles(): Promise<Published<LiveVehicle>> {
    return this.read(this.urls.vehicles, (entity, at) => {
      const { vehicle } = entity;
      const id = this.id(vehicle?.vehicle?.id);
      const tripId = this.id(vehicle?.trip?.tripId);
      const lineId = this.id(vehicle?.trip?.routeId);
      const position = vehicle?.position;
      if (!vehicle || !id || !tripId || !lineId || !position) return undefined;
      const { latitude: lat, longitude: lon } = position;
      // One without a fix says 0, 0, and some report from the wrong place.
      const { area } = this.where;
      const inside =
        lat >= area.minLat && lat <= area.maxLat && lon >= area.minLon && lon <= area.maxLon;
      if (!inside) return undefined;
      return { id, tripId, lineId, lat, lon, seenAt: toDate(vehicle.timestamp) ?? at };
    });
  }

  /** Sofia repeats a notice for every line it is about, so equal ones become one. */
  async alerts(): Promise<Published<LiveAlert>> {
    const { at, items } = await this.read(this.urls.alerts, ({ alert }) => {
      const texts = alert ? toTexts(alert) : undefined;
      if (!alert || !texts?.size) return undefined;
      const about = alert.informedEntity ?? [];
      const ids = (raw: (string | undefined)[]) => [
        ...new Set(raw.map((r) => this.id(r)).filter((r) => r !== undefined)),
      ];
      const effect = EFFECTS[alert.effect ?? 0] ?? AlertEffect.Other;
      return {
        // From what it says: Sofia's own ids are new every time the feed is read.
        id: `${this.city}:${hash([effect, ...texts].join('\n'))}`,
        effect,
        lineIds: ids(about.map((e) => e.routeId ?? e.trip?.routeId)),
        stopIds: ids(about.map((e) => e.stopId)),
        periods: (alert.activePeriod ?? []).map((p) => ({
          start: toDate(p.start),
          end: toDate(p.end),
        })),
        texts,
        links: toLinks(alert.url),
      };
    });
    const byId = new Map<string, LiveAlert>();
    for (const alert of items) {
      const same = byId.get(alert.id);
      if (!same) {
        byId.set(alert.id, alert);
        continue;
      }
      same.lineIds = [...new Set([...same.lineIds, ...alert.lineIds])];
      same.stopIds = [...new Set([...same.stopIds, ...alert.stopIds])];
      same.periods = [...same.periods, ...alert.periods];
    }
    return { at, items: [...byId.values()] };
  }

  /** Reads one of the feeds, leaving out what `pick` can't use. */
  private async read<T>(
    url: string,
    pick: (entity: GtfsEntity, at: Date) => T | undefined,
  ): Promise<Published<T>> {
    const feed = decodeFeed(await fetchBytes(url, this.timeoutMs));
    const at = toDate(feed.header.timestamp);
    if (!at) throw new Error('the feed does not say when it was made');
    const items = (feed.entity ?? [])
      .filter((entity) => !entity.isDeleted)
      .map((entity) => pick(entity, at))
      .filter((item) => item !== undefined);
    return { at, items };
  }

  /** The id with its city, as in the timetable. */
  private id(raw: string | undefined): string | undefined {
    return raw && raw.length <= MAX_ID ? `${this.city}:${raw}` : undefined;
  }
}

/** GTFS-Realtime's effects by their number. */
const EFFECTS: Record<number, AlertEffect> = {
  1: AlertEffect.NoService,
  2: AlertEffect.ReducedService,
  3: AlertEffect.Delays,
  4: AlertEffect.Detour,
  5: AlertEffect.ExtraService,
  6: AlertEffect.ModifiedService,
  9: AlertEffect.StopMoved,
};

/** Seconds since 1970. Undefined, zero and nonsense are no time. */
function toDate(seconds: number | undefined): Date | null {
  if (!seconds || seconds < 0 || seconds > 8.64e12) return null;
  return new Date(seconds * 1000);
}

/** When it leaves; at the last stop some feeds only say when it arrives. */
function timeOf(s: GtfsStopTime): Date | null {
  if (s.scheduleRelationship === STOP_NO_DATA) return null;
  return toDate(s.departure?.time) ?? toDate(s.arrival?.time);
}

/** Its title, when it has one, and its text, in each language. */
function toTexts(alert: GtfsAlert): Map<string, string> {
  const parts = new Map<string, string[]>();
  for (const source of [alert.headerText, alert.descriptionText]) {
    for (const { text, language } of source?.translation ?? []) {
      const plain = plainText(text.slice(0, MAX_HTML)).slice(0, MAX_TEXT);
      if (!plain) continue;
      const key = languageOf(language);
      const own = parts.get(key) ?? [];
      if (!own.includes(plain)) own.push(plain);
      parts.set(key, own);
    }
  }
  return new Map([...parts].map(([language, own]) => [language, own.join('\n')]));
}

function toLinks(url: GtfsText | undefined): Map<string, string> {
  const links = new Map<string, string>();
  for (const { text, language } of url?.translation ?? []) {
    if (text.length <= MAX_LINK && URL.canParse(text) && new URL(text).protocol === 'https:')
      links.set(languageOf(language), text);
  }
  return links;
}

/** `bg` for `bg-BG`. A text without a language is in the city's own. */
function languageOf(language: string | undefined): string {
  return language?.toLowerCase().split('-')[0] || 'bg';
}

const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** Downloads a feed, giving up when it's larger than any feed we know. */
async function fetchBytes(url: string, timeoutMs: number): Promise<Uint8Array> {
  const response = await fetch(url, {
    headers: { Accept: 'application/x-protobuf, application/octet-stream' },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok || !response.body) throw new Error(`it answered ${response.status}`);
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error('it is too large');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
