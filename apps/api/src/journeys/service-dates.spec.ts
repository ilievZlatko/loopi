import {
  localDate,
  planDay,
  planParts,
  planTime,
  serviceDayOf,
  serviceDayStart,
  startOfDay,
  timetableNotice,
  utcOffsetMs,
} from './service-dates';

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

describe('planDay', () => {
  const zone = 'Europe/Sofia';

  it('leaves a day inside the feed alone, its first and last included', () => {
    for (const date of ['2026-08-13', '2026-12-10', '2026-12-31']) {
      const plan = planDay(date, range, zone);
      expect(plan).toMatchObject({ date, estimated: false });
      const at = new Date(`${date}T08:00:00Z`);
      expect(plan.move(at)).toEqual(at);
    }
  });

  it('takes the same weekday of the last week for a day after the feed', () => {
    const plan = planDay('2027-01-01', range, zone); // a Friday
    expect(plan).toMatchObject({ date: '2026-12-25', estimated: true });
    expect(plan.move(new Date('2026-12-25T08:00:00+02:00'))).toEqual(
      new Date('2027-01-01T08:00:00+02:00'),
    );
    // A trip that leaves after midnight still belongs to the day before.
    expect(plan.move(new Date('2026-12-26T00:20:00+02:00'))).toEqual(
      new Date('2027-01-02T00:20:00+02:00'),
    );
  });

  it('keeps the local time in summer time', () => {
    const plan = planDay('2027-04-06', range, zone);
    expect(plan.date).toBe('2026-12-29');
    expect(sofia(plan.move(new Date('2026-12-29T08:00:00+02:00')))).toBe('Tue 6 Apr, 08:00');
  });
});

describe('planParts', () => {
  const zone = 'Europe/Sofia';
  const parts = (from: string, to: string) =>
    planParts(new Date(from), new Date(to), range, zone).map((p) => [
      sofia(p.start),
      sofia(p.end),
      sofia(p.planFrom),
      sofia(p.planTo),
    ]);

  it('is one part inside the feed', () => {
    expect(parts('2026-12-10T22:00:00+02:00', '2026-12-11T22:00:00+02:00')).toEqual([
      ['Thu 10 Dec, 22:00', 'Fri 11 Dec, 22:00', 'Thu 10 Dec, 22:00', 'Fri 11 Dec, 22:00'],
    ]);
  });

  it('is cut at the end of the feed: tonight is real, tomorrow an earlier week', () => {
    expect(parts('2026-12-31T22:00:00+02:00', '2027-01-01T22:00:00+02:00')).toEqual([
      ['Thu 31 Dec, 22:00', 'Fri 1 Jan, 00:00', 'Thu 31 Dec, 22:00', 'Fri 1 Jan, 00:00'],
      ['Fri 1 Jan, 00:00', 'Fri 1 Jan, 22:00', 'Fri 25 Dec, 00:00', 'Fri 25 Dec, 22:00'],
    ]);
  });

  it('goes on past the last week’s end, long after the feed', () => {
    expect(parts('2027-01-07T22:00:00+02:00', '2027-01-08T22:00:00+02:00')).toEqual([
      ['Thu 7 Jan, 22:00', 'Fri 8 Jan, 00:00', 'Thu 31 Dec, 22:00', 'Fri 1 Jan, 00:00'],
      ['Fri 8 Jan, 00:00', 'Fri 8 Jan, 22:00', 'Fri 25 Dec, 00:00', 'Fri 25 Dec, 22:00'],
    ]);
  });

  it('is cut at the start of the feed, too', () => {
    expect(parts('2026-08-12T22:00:00+03:00', '2026-08-13T22:00:00+03:00')).toEqual([
      ['Wed 12 Aug, 22:00', 'Thu 13 Aug, 00:00', 'Wed 19 Aug, 22:00', 'Thu 20 Aug, 00:00'],
      ['Thu 13 Aug, 00:00', 'Thu 13 Aug, 22:00', 'Thu 13 Aug, 00:00', 'Thu 13 Aug, 22:00'],
    ]);
  });
});

describe('localDate', () => {
  it('is the city’s date, which is a day ahead late in the UTC evening', () => {
    expect(localDate(new Date('2026-12-10T21:30:00Z'))).toBe('2026-12-10');
    expect(localDate(new Date('2026-12-10T22:30:00Z'))).toBe('2026-12-11');
  });
});

describe('utcOffsetMs', () => {
  it('knows Sofia winter and summer time', () => {
    expect(utcOffsetMs(new Date('2026-12-08T12:00:00Z'), 'Europe/Sofia')).toBe(2 * hour);
    expect(utcOffsetMs(new Date('2026-07-08T12:00:00Z'), 'Europe/Sofia')).toBe(3 * hour);
  });
});

describe('startOfDay', () => {
  it('is local midnight, in winter, in summer and on the day the clocks change', () => {
    const at = (date: string, plus?: number) =>
      startOfDay(date, 'Europe/Sofia', plus).toISOString();
    expect(at('20261231')).toBe('2026-12-30T22:00:00.000Z');
    expect(at('20261231', 1)).toBe('2026-12-31T22:00:00.000Z');
    expect(at('20270624')).toBe('2027-06-23T21:00:00.000Z');
    expect(at('20270328')).toBe('2027-03-27T22:00:00.000Z');
    expect(at('20270328', 1)).toBe('2027-03-28T21:00:00.000Z');
  });
});

describe('serviceDayStart', () => {
  it('is 12 hours before noon, which is not midnight when the clocks change', () => {
    const at = (date: string) => serviceDayStart(date, 'Europe/Sofia').toISOString();
    expect(at('2026-12-24')).toBe('2026-12-23T22:00:00.000Z');
    expect(at('2027-03-28')).toBe('2027-03-27T21:00:00.000Z');
  });
});

describe('serviceDayOf', () => {
  const dayOf = (at: string, seconds: number) =>
    serviceDayOf(new Date(at), seconds, 'Europe/Sofia').date;

  it('gives a night bus the day its timetable counts from', () => {
    // 24:15 is yesterday's, 00:15 today's, and both can be some minutes late.
    expect(dayOf('2026-12-24T00:20:00+02:00', 24.25 * 3600)).toBe('2026-12-23');
    expect(dayOf('2026-12-24T00:20:00+02:00', 0.25 * 3600)).toBe('2026-12-24');
    expect(dayOf('2026-12-24T00:05:00+02:00', 23.9 * 3600)).toBe('2026-12-23');
    // Early for its first stop just after midnight.
    expect(dayOf('2026-12-23T23:58:00+02:00', 0)).toBe('2026-12-24');
    expect(dayOf('2026-12-24T12:00:00+02:00', 12 * 3600)).toBe('2026-12-24');
  });
});

describe('timetableNotice', () => {
  const notice = (iso: string) => timetableNotice('Varna', range, new Date(iso), 'Europe/Sofia');

  it('says nothing while the timetable has more than two weeks left', () => {
    expect(notice('2026-12-16T12:00:00+02:00')).toBeNull();
  });

  it('warns in the last two weeks, with the last day and the days left', () => {
    expect(notice('2026-12-18T12:00:00+02:00')).toEqual({
      stage: 'ends',
      text: "Varna's timetable ends on 31 Dec 2026, in 14 days. Without a newer one its times will be estimated.",
    });
    expect(notice('2026-12-31T12:00:00+02:00')?.text).toMatch(/in 1 day\./);
  });

  it('says the times are estimated once it has ended', () => {
    expect(notice('2027-01-01T00:00:00+02:00')).toEqual({
      stage: 'ended',
      text: "Varna's timetable ended on 31 Dec 2026. Its times are estimated until there is a newer one.",
    });
  });
});
