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
  const planAt = moveWeeks(requested, weeks, timeZone);
  return { planAt, offsetMs: t - planAt.getTime() };
}

/** The same weekday and local time, some weeks later or, with a minus, earlier. */
function moveWeeks(at: Date, weeks: number, timeZone: string): Date {
  const moved = at.getTime() + weeks * week;
  return new Date(moved + utcOffsetMs(at, timeZone) - utcOffsetMs(new Date(moved), timeZone));
}

/** Which day's times to show for a day that may be outside the timetable. */
export interface PlanDay {
  /** The day to ask the planner for (`YYYY-MM-DD`, local). */
  date: string;
  /** Whether it's another day than the one asked for. */
  estimated: boolean;
  /** Moves a time of the planner's day to the rider's. */
  move(at: Date): Date;
}

/** `planTime` for a whole service day. */
export function planDay(date: string, range: ServiceRange, timeZone: string): PlanDay {
  // Midday tells the day apart from its neighbours in winter and in summer time.
  const midday = new Date(startOfDay(date.replaceAll('-', ''), timeZone).getTime() + day / 2);
  const { planAt, offsetMs } = planTime(midday, range, timeZone);
  const weeks = Math.round(offsetMs / week);
  return {
    date: localDate(planAt, timeZone),
    estimated: weeks !== 0,
    move: (at) => (weeks === 0 ? at : moveWeeks(at, weeks, timeZone)),
  };
}

/** A part of a stretch of time that one week of the timetable answers. */
export interface PlanPart {
  /** When the part starts and ends for the rider. */
  start: Date;
  end: Date;
  /** The same, in the timetable's own days. */
  planFrom: Date;
  planTo: Date;
  /** Add to the planner's times to get the rider's: 0 inside the feed. */
  offsetMs: number;
}

/**
 * `planTime` for a stretch of time, cut where the timetable starts or ends: on
 * its last evening, tonight has its own times and tomorrow an earlier week's.
 */
export function planParts(from: Date, to: Date, range: ServiceRange, timeZone: string): PlanPart[] {
  const parts: PlanPart[] = [];
  let start = from;
  while (start < to) {
    const { planAt, offsetMs } = planTime(start, range, timeZone);
    let end = to.getTime();
    if (planAt < range.end) end = Math.min(end, range.end.getTime() + offsetMs);
    if (start < range.start) end = Math.min(end, range.start.getTime());
    parts.push({
      start,
      end: new Date(end),
      planFrom: planAt,
      planTo: new Date(end - offsetMs),
      offsetMs,
    });
    start = new Date(end);
  }
  return parts;
}

/** The local calendar date (`YYYY-MM-DD`) of an instant. */
export function localDate(instant: Date, timeZone = 'Europe/Sofia'): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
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

/**
 * When a service day (`YYYY-MM-DD`) begins, which times over 24:00 count from.
 * GTFS says 12 hours before noon: midnight, but for the two nights the clocks change.
 */
export function serviceDayStart(date: string, timeZone: string): Date {
  const noon = Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
    12,
  );
  return new Date(noon - utcOffsetMs(new Date(noon), timeZone) - day / 2);
}

/**
 * The service day a trip runs on, when it's expected at a stop at `at` and its
 * timetable has it there `seconds` into the day. A night bus at 00:20 can belong
 * to today (00:15) or to yesterday (24:15).
 */
export function serviceDayOf(
  at: Date,
  seconds: number,
  timeZone: string,
): { date: string; start: Date } {
  const days = [-1, 0, 1].map((n) => {
    const date = localDate(new Date(at.getTime() + n * day), timeZone);
    const start = serviceDayStart(date, timeZone);
    return { date, start, off: Math.abs(start.getTime() + seconds * 1000 - at.getTime()) };
  });
  const { date, start } = days.reduce((best, d) => (d.off < best.off ? d : best));
  return { date, start };
}

/** How long before a timetable ends to start warning. */
const WARNING_DAYS = 14;

/**
 * What to tell whoever runs the API when a city's timetable is about to run out
 * or has run out, or null while it has more than two weeks left. Riders
 * see "estimated" times instead (`timetable_estimated`).
 */
export function timetableNotice(
  cityName: string,
  range: ServiceRange,
  now: Date,
  timeZone: string,
): { stage: 'ends' | 'ended'; text: string } | null {
  const daysLeft = Math.ceil((range.end.getTime() - now.getTime()) / day);
  if (daysLeft > WARNING_DAYS) return null;
  const last = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(range.end.getTime() - 1));
  return daysLeft <= 0
    ? {
        stage: 'ended',
        text: `${cityName}'s timetable ended on ${last}. Its times are estimated until there is a newer one.`,
      }
    : {
        stage: 'ends',
        text: `${cityName}'s timetable ends on ${last}, in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}. Without a newer one its times will be estimated.`,
      };
}
