import type { components } from '@loopi/api-client';
import { intlLocale } from '@/core/locale';
import { type ClockFormat, clockFormat } from '@/core/preferences-store';

export type LineSummary = components['schemas']['LineSummaryDto'];
export type LineDetail = components['schemas']['LineDetailDto'];
export type LineDirection = components['schemas']['LineDirectionDto'];
export type ScheduledVehicle = components['schemas']['ScheduledVehicleDto'];
export type StopDepartures = components['schemas']['StopDeparturesDto'];
export type Departure = components['schemas']['DepartureDto'];

export type ModeFilter = 'all' | 'bus' | 'trolleybus';

const TIME_ZONE = 'Europe/Sofia';

/** A date's parts in Varna. */
function partsIn(instant: Date): { date: string; hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number(get('hour')),
    minute: Number(get('minute')),
  };
}

/** Today's date in Varna, `YYYY-MM-DD`. */
export const todayIn = (now: Date) => partsIn(now).date;

/** The next `count` service days from today, as `YYYY-MM-DD`. */
export function nextDays(now: Date, count: number): string[] {
  const today = todayIn(now);
  // Noon UTC never crosses a date line in Varna, whatever the season.
  const base = Date.parse(`${today}T12:00:00Z`);
  return Array.from({ length: count }, (_, i) =>
    new Date(base + i * 24 * 60 * 60_000).toISOString().slice(0, 10),
  );
}

/**
 * An hour of the timetable as the rider reads clocks: "8" in 24-hour time;
 * "8" and "PM" ("8" and "ч." style periods in other languages) in 12-hour time.
 */
export function hourLabel(
  hour: number,
  locale: string,
  clock: ClockFormat = clockFormat(),
): { hour: string; period?: string } {
  if (clock === '24h') return { hour: String(hour) };
  const parts = new Intl.DateTimeFormat(intlLocale(locale), {
    hour: 'numeric',
    hourCycle: 'h12',
    timeZone: 'UTC',
  }).formatToParts(new Date(Date.UTC(2026, 0, 1, hour)));
  return {
    hour: parts.find((p) => p.type === 'hour')?.value ?? String(hour % 12 || 12),
    period: parts.find((p) => p.type === 'dayPeriod')?.value,
  };
}

/** A calendar day's short weekday and date: { weekday: "Tue", day: 8 }, "вт" in Bulgarian. */
export function dayParts(date: string, locale: string): { weekday: string; day: number } {
  const d = new Date(`${date}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: 'short',
    timeZone: 'UTC',
  }).format(d);
  return { weekday, day: d.getUTCDate() };
}

/** Lines matching the search text (number or either end) and the mode chip. */
export function filterLines(
  lines: readonly LineSummary[],
  text: string,
  mode: ModeFilter,
): LineSummary[] {
  const q = text.trim().toLocaleLowerCase();
  return lines.filter((line) => {
    if (mode !== 'all' && line.mode !== mode) return false;
    if (!q) return true;
    return (
      line.name.toLocaleLowerCase().startsWith(q) ||
      line.from.toLocaleLowerCase().includes(q) ||
      line.to.toLocaleLowerCase().includes(q)
    );
  });
}

/** The first departure at or after now; undefined when the day's are all gone. */
export function nextDeparture<T extends { time: string }>(
  departures: readonly T[],
  now: Date,
): T | undefined {
  // A bus leaving this minute still counts.
  const from = now.getTime() - 59_000;
  return departures.find((d) => Date.parse(d.time) >= from);
}

/** Whole minutes from now until a time, never below 0. */
export function minutesUntil(time: string, now: Date): number {
  return Math.max(0, Math.floor((Date.parse(time) - now.getTime()) / 60_000));
}

export interface HourRow {
  hour: number;
  /** The current hour in Varna, on today's timetable. */
  current: boolean;
  times: { time: string; minute: number; past: boolean; next: boolean }[];
}

/**
 * The day as rows of an hour each (screens 14 and 14b), in time order.
 * Trips after midnight come last, still on the day they belong to. `now`
 * marks past times, the next one and the current hour; leave it out for
 * another day.
 */
export function hourRows(departures: readonly { time: string }[], now?: Date): HourRow[] {
  const next = now ? nextDeparture(departures, now) : undefined;
  const current = now ? partsIn(now) : undefined;
  const rows: HourRow[] = [];
  for (const d of departures) {
    const at = partsIn(new Date(d.time));
    let row = rows[rows.length - 1];
    if (!row || row.hour !== at.hour) {
      row = {
        hour: at.hour,
        current: current !== undefined && current.date === at.date && current.hour === at.hour,
        times: [],
      };
      rows.push(row);
    }
    row.times.push({
      time: d.time,
      minute: at.minute,
      past: now !== undefined && d !== next && Date.parse(d.time) < now.getTime(),
      next: d === next,
    });
  }
  return rows;
}

/** Two digits: 5 → "05". */
export const twoDigits = (n: number) => String(n).padStart(2, '0');

/**
 * How far a stop is on foot from `from` ([lon, lat]): the straight line
 * stretched by a third for the streets, at 80 m a minute. Metres are rounded
 * to 10.
 */
export function walkTo(
  from: readonly [number, number],
  stop: { lat: number; lon: number },
): { meters: number; minutes: number } {
  const k = Math.cos(((from[1] + stop.lat) / 2) * (Math.PI / 180));
  const straight = Math.hypot((stop.lat - from[1]) * 111_320, (stop.lon - from[0]) * 111_320 * k);
  const meters = Math.round((straight * 1.3) / 10) * 10;
  return { meters, minutes: Math.max(1, Math.round(meters / 80)) };
}

/**
 * Stops whose name contains the search text, for the Schedule search: names
 * starting with it first, then by name. Empty text finds none.
 */
export function filterStops<T extends { id: string; name: string }>(
  stops: readonly T[],
  text: string,
  limit = 8,
): T[] {
  const q = text.trim().toLocaleLowerCase();
  if (q.length < 2) return [];
  return stops
    .filter((s) => s.name.toLocaleLowerCase().includes(q))
    .sort((a, b) => {
      const sa = a.name.toLocaleLowerCase().startsWith(q) ? 0 : 1;
      const sb = b.name.toLocaleLowerCase().startsWith(q) ? 0 : 1;
      return sa - sb || a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

/** A month as `YYYY-MM`, moved by `by` months. */
export function addMonths(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return d.toISOString().slice(0, 7);
}

/**
 * A month's calendar weeks, Monday first: each a row of seven `YYYY-MM-DD`
 * dates, with undefined before the 1st and after the last day.
 */
export function monthWeeks(month: string): (string | undefined)[][] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: (string | undefined)[] = Array.from({ length: lead }, () => undefined);
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, '0')}`);
  while (cells.length % 7 !== 0) cells.push(undefined);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/**
 * When a saved timetable answer was loaded, for the offline note: the time
 * alone today ("14:05"), with the day before that ("12 Dec, 14:05").
 */
export function savedAtLabel(
  at: number,
  now: Date,
  locale: string,
  clock: ClockFormat = clockFormat(),
): string {
  const instant = new Date(at);
  const time = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: TIME_ZONE,
    hour: clock === '12h' ? 'numeric' : '2-digit',
    minute: '2-digit',
    hourCycle: clock === '12h' ? 'h12' : 'h23',
  }).format(instant);
  if (partsIn(instant).date === partsIn(now).date) return time;
  const day = new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
  }).format(instant);
  return `${day}, ${time}`;
}
