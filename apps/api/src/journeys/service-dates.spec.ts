import { feedNotice, planTime, utcOffsetMs } from './service-dates';

// The Varna feed checked on 2026-12-07: 13 August to 31 December 2026, Sofia time.
const range = {
  start: new Date('2026-08-13T00:00:00+03:00'),
  end: new Date('2027-01-01T00:00:00+02:00'),
};
const hour = 60 * 60_000;

const sofia = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Sofia',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);

describe('planTime', () => {
  it('leaves a time inside the feed alone', () => {
    const t = new Date('2026-12-08T09:00:00+02:00');
    expect(planTime(t, range)).toEqual({ planAt: t, offsetMs: 0 });
  });

  it('maps a day after the feed to the same weekday in its last week', () => {
    const t = new Date('2027-01-05T09:00:00+02:00'); // a Tuesday
    const { planAt, offsetMs } = planTime(t, range);
    expect(sofia(planAt)).toBe('Tue 29 Dec, 09:00');
    expect(planAt.getTime() + offsetMs).toBe(t.getTime());
  });

  it('keeps the local time across a change to summer time', () => {
    const t = new Date('2027-04-06T09:00:00+03:00'); // summer time, a Tuesday
    const { planAt, offsetMs } = planTime(t, range);
    expect(sofia(planAt)).toBe('Tue 29 Dec, 09:00');
    expect(planAt.getTime() + offsetMs).toBe(t.getTime());
  });

  it('maps a day before the feed to its first week', () => {
    const t = new Date('2026-08-01T18:30:00+03:00'); // a Saturday
    expect(sofia(planTime(t, range).planAt)).toBe('Sat 15 Aug, 18:30');
  });

  it('gives up on a feed shorter than a week', () => {
    const short = { start: range.start, end: new Date(range.start.getTime() + 72 * hour) };
    const t = new Date('2026-12-08T09:00:00+02:00');
    expect(planTime(t, short).offsetMs).toBe(0);
  });
});

describe('utcOffsetMs', () => {
  it('knows Sofia winter and summer time', () => {
    expect(utcOffsetMs(new Date('2026-12-08T12:00:00Z'), 'Europe/Sofia')).toBe(2 * hour);
    expect(utcOffsetMs(new Date('2026-07-08T12:00:00Z'), 'Europe/Sofia')).toBe(3 * hour);
  });
});

describe('feedNotice', () => {
  it('says nothing while the feed has more than two weeks left', () => {
    expect(feedNotice(range, new Date('2026-12-16T12:00:00+02:00'))).toBeNull();
  });

  it('warns in the last two weeks, with the last day and the days left', () => {
    expect(feedNotice(range, new Date('2026-12-18T12:00:00+02:00'))).toBe(
      'The timetable ends on 31 Dec 2026, in 14 days. Run `pnpm feed` to look for a newer one.',
    );
    expect(feedNotice(range, new Date('2026-12-31T12:00:00+02:00'))).toMatch(/in 1 day\./);
  });

  it('says the times are estimated once the feed has ended', () => {
    expect(feedNotice(range, new Date('2027-01-01T00:00:00+02:00'))).toBe(
      'The timetable ended on 31 Dec 2026: journey and schedule times are estimated. Run `pnpm feed` to look for a newer one.',
    );
  });
});
