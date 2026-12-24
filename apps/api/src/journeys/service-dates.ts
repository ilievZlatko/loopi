/** The days a city's timetable covers: start inclusive, end exclusive. */
export interface ServiceRange {
  start: Date;
  end: Date;
}

/** Where to plan when the rider's time is outside the feed. */
export interface PlanTime {
  /** The time to ask the planner for. */
  planAt: Date;
  /** Add to the planner's times to get the rider's: 0 inside the feed. */
  offsetMs: number;
}

const day = 24 * 60 * 60_000;
const week = 7 * day;

/**
 * The date fallback. Most feeds run for a few months at a time, and a new one doesn't always come before the
 * old one ends. Outside its dates, plan on the same weekday and local time in
 * the feed's nearest week, and move the answers back to the rider's day.
 * Whole weeks keep the weekday; the time-zone fix keeps the local time when
 * summer time differs between the two days.
 */
export function planTime(
  requested: Date,
  range: ServiceRange,
  timeZone = 'Europe/Sofia',
): PlanTime {
  const t = requested.getTime();
  const start = range.start.getTime();
  const end = range.end.getTime();
  if (t >= start && t < end) return { planAt: requested, offsetMs: 0 };
  // Too short a feed to hold a whole week: nothing sensible to map to.
  if (end - start < week) return { planAt: requested, offsetMs: 0 };

  // The fewest whole weeks that bring the time inside the feed.
  const weeks = t >= end ? -(Math.floor((t - end) / week) + 1) : Math.ceil((start - t) / week);
  let planAt = t + weeks * week;
  planAt += utcOffsetMs(requested, timeZone) - utcOffsetMs(new Date(planAt), timeZone);
  return { planAt: new Date(planAt), offsetMs: t - planAt };
}

/** The zone's offset from UTC at that moment, such as +2 h in Sofia's winter. */
export function utcOffsetMs(at: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(at)
    .find((part) => part.type === 'timeZoneName')?.value;
  const match = /GMT([+-])(\d{2}):(\d{2})/.exec(name ?? '');
  if (!match) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return (match[1] === '-' ? -minutes : minutes) * 60_000;
}

/**
 * Local midnight at the start of a day given as `YYYYMMDD`, or as many days
 * later as `plusDays`.
 */
export function startOfDay(date: string, timeZone: string, plusDays = 0): Date {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(4, 6));
  const utc = Date.UTC(year, month - 1, Number(date.slice(6, 8)) + plusDays);
  return new Date(utc - utcOffsetMs(new Date(utc), timeZone));
}

/** How long before the feed ends to start warning. */
export const FEED_WARNING_DAYS = 14;

/**
 * A warning for whoever runs the API when a city's timetable is about to run out
 * or has run out, or null while it has more than two weeks left. Riders
 * see "estimated" times instead (`timetable_estimated`).
 */
export function feedNotice(
  cityName: string,
  range: ServiceRange,
  now: Date,
  timeZone = 'Europe/Sofia',
): string | null {
  const daysLeft = Math.ceil((range.end.getTime() - now.getTime()) / day);
  if (daysLeft > FEED_WARNING_DAYS) return null;
  const last = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(range.end.getTime() - 1));
  const renew = 'Run `make feed` to look for a newer one.';
  return daysLeft <= 0
    ? `${cityName}'s timetable ended on ${last}: its times are estimated. ${renew}`
    : `${cityName}'s timetable ends on ${last}, in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}. ${renew}`;
}
