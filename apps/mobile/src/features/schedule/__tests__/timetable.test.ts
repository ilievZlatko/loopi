import {
  dayParts,
  filterLines,
  hourRows,
  type LineSummary,
  minutesUntil,
  nextDays,
  nextDeparture,
  todayIn,
  walkTo,
} from '../timetable';

// Varna is UTC+2 in December.
const at = (hm: string, day = '2026-12-10') => new Date(`${day}T${hm}:00+02:00`);
const dep = (hm: string, day?: string) => ({ time: at(hm, day).toISOString() });

describe('days', () => {
  it('starts from the date in Varna, not the phone’s', () => {
    expect(todayIn(new Date('2026-12-10T22:30:00Z'))).toBe('2026-12-11');
    expect(nextDays(at('09:00'), 3)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12']);
  });

  it('crosses months and the clock change', () => {
    expect(nextDays(at('23:59', '2027-03-27'), 3)).toEqual([
      '2027-03-27',
      '2027-03-28',
      '2027-03-29',
    ]);
  });

  it('splits a day into its weekday and date in the rider’s language', () => {
    expect(dayParts('2026-12-08', 'en')).toEqual({ weekday: 'Tue', day: 8 });
    expect(dayParts('2026-12-08', 'bg')).toEqual({ weekday: 'вт', day: 8 });
  });
});

describe('filterLines', () => {
  const line = (
    name: string,
    mode: 'bus' | 'trolleybus',
    from: string,
    to: string,
  ): LineSummary => ({
    id: name,
    name,
    mode,
    color: '#000000',
    from,
    to,
  });
  const lines = [
    line('9', 'bus', 'Railway Station', 'Golden Sands'),
    line('17', 'bus', 'Galata', 'Pochivka'),
    line('82', 'trolleybus', 'Railway Station', 'Vladislavovo'),
  ];

  it('matches a number from its start, and either end anywhere', () => {
    expect(filterLines(lines, '1', 'all').map((l) => l.name)).toEqual(['17']);
    expect(filterLines(lines, 'station', 'all').map((l) => l.name)).toEqual(['9', '82']);
  });

  it('keeps to the chosen mode', () => {
    expect(filterLines(lines, '', 'trolleybus').map((l) => l.name)).toEqual(['82']);
    expect(filterLines(lines, 'station', 'bus').map((l) => l.name)).toEqual(['9']);
  });
});

describe('departures', () => {
  const day = [dep('08:02'), dep('08:12'), dep('08:42'), dep('09:02'), dep('00:15', '2026-12-11')];

  it('finds the next one, counting a bus leaving this minute', () => {
    expect(nextDeparture(day, at('08:12'))).toBe(day[1]);
    expect(nextDeparture(day, new Date(at('08:12').getTime() + 30_000))).toBe(day[1]);
    expect(nextDeparture(day, at('08:13'))).toBe(day[2]);
    expect(nextDeparture(day, at('23:59', '2026-12-11'))).toBeUndefined();
  });

  it('counts whole minutes until a time, never below 0', () => {
    expect(minutesUntil(at('08:42').toISOString(), at('08:39'))).toBe(3);
    expect(minutesUntil(at('08:42').toISOString(), at('08:50'))).toBe(0);
  });

  it('groups by hour in order, with trips after midnight last', () => {
    const rows = hourRows(day, at('08:30'));
    expect(rows.map((r) => r.hour)).toEqual([8, 9, 0]);
    expect(rows[0]!.current).toBe(true);
    expect(rows[0]!.times.map((x) => [x.minute, x.past, x.next])).toEqual([
      [2, true, false],
      [12, true, false],
      [42, false, true],
    ]);
    expect(rows[2]!.current).toBe(false);
  });

  it('marks nothing on another day', () => {
    const rows = hourRows(day);
    expect(rows.flatMap((r) => r.times).some((x) => x.past || x.next)).toBe(false);
    expect(rows.some((r) => r.current)).toBe(false);
  });
});

describe('walkTo', () => {
  it('stretches the straight line for the streets, at 80 m a minute', () => {
    // About 92 m apart, due north.
    expect(walkTo([27.91, 43.2], { lat: 43.20083, lon: 27.91 })).toEqual({
      meters: 120,
      minutes: 2,
    });
  });

  it('is at least a minute', () => {
    expect(walkTo([27.91, 43.2], { lat: 43.2, lon: 27.91 }).minutes).toBe(1);
  });
});
