import { FakeClock } from '../common/clock';
import { type OtpLeg, OtpTripPlanner, toLeg } from './otp-planner';

const ride = (mode: string, more: Partial<OtpLeg> = {}): OtpLeg => ({
  mode,
  transitLeg: true,
  distance: 900,
  headsign: 'ОБЕЛЯ',
  start: { scheduledTime: '2026-12-24T10:00:00+02:00', estimated: null },
  end: { scheduledTime: '2026-12-24T10:05:00+02:00', estimated: null },
  from: {
    lat: 42.68,
    lon: 23.31,
    stop: { gtfsId: 'sofia:M1', name: 'ВИТОША', english: 'Vitosha' },
  },
  to: {
    lat: 42.7,
    lon: 23.32,
    stop: { gtfsId: 'sofia:M2', name: 'СЕРДИКА II', english: 'Serdica II' },
  },
  route: { gtfsId: 'sofia:M', shortName: 'M2', color: '1C75BC' },
  trip: { gtfsId: 'sofia:T1', arrivalStoptime: { stop: { name: 'ОБЕЛЯ', english: 'Obelya' } } },
  intermediateStops: [],
  legGeometry: null,
  ...more,
});

describe('toLeg', () => {
  it.each([
    ['SUBWAY', 'metro'],
    ['TRAM', 'tram'],
    ['TROLLEYBUS', 'trolleybus'],
    ['BUS', 'bus'],
    ['FUNICULAR', 'other'],
  ])('takes a ride on a %s for a %s ride, with its line', (mode, expected) => {
    expect(toLeg(ride(mode))).toMatchObject({
      mode: expected,
      line: { id: 'sofia:M', name: 'M2', color: '1C75BC' },
      tripId: 'sofia:T1',
      headsign: { name: 'ОБЕЛЯ', english: 'Obelya' },
      from: { stopId: 'sofia:M1' },
      to: { stopId: 'sofia:M2', name: 'СЕРДИКА II', english: 'Serdica II' },
    });
  });

  it('leaves when it is expected to, with the timetable’s times beside', () => {
    const late = ride('BUS', {
      start: {
        scheduledTime: '2026-12-24T10:00:00+02:00',
        estimated: { time: '2026-12-24T10:04:00+02:00' },
      },
    });
    expect(toLeg(late)).toMatchObject({
      start: new Date('2026-12-24T10:04:00+02:00'),
      end: new Date('2026-12-24T10:05:00+02:00'),
      scheduled: { start: new Date('2026-12-24T10:00:00+02:00') },
    });
  });

  it('takes everything off a line for a walk', () => {
    const walk = toLeg(
      ride('WALK', {
        transitLeg: false,
        headsign: null,
        route: null,
        trip: null,
        from: { lat: 42.68, lon: 23.31, stop: null },
      }),
    );
    expect(walk).toMatchObject({ mode: 'walk', from: { name: null } });
    expect(walk.from.stopId).toBeUndefined();
    expect(walk.tripId).toBeUndefined();
    expect(walk.scheduled).toBeUndefined();
    expect(walk.line).toBeUndefined();
    expect(walk.headsign).toBeUndefined();
  });

  it('falls back to the sign when the last stop is not known', () => {
    expect(toLeg(ride('BUS', { trip: null })).headsign).toEqual({ name: 'ОБЕЛЯ' });
  });
});

describe('OtpTripPlanner', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    // As OpenTripPlanner answered for a graph built on 24 Dec 2026.
    [1766527200, '2026-12-24'],
    // Built in summer, from midnight in summer time; and just after the clocks changed.
    [Date.parse('2025-07-01T00:00:00+03:00') / 1000, '2026-07-01'],
    [Date.parse('2025-10-26T00:00:00+03:00') / 1000, '2026-10-26'],
  ])('knows the day the graph was built from its first day (%s)', async (start, day) => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(Response.json({ data: { serviceTimeRange: { start } } }));
    const planner = new OtpTripPlanner('http://planner', new FakeClock());
    await expect(planner.renewedOn()).resolves.toBe(day);
  });

  it('asks only for the trips that run on the day', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValue(
      Response.json({
        data: {
          route: {
            patterns: [
              {
                code: 'out',
                tripsOnServiceDate: [
                  {
                    trip: {
                      gtfsId: 'sofia:T1',
                      stoptimesForDate: [
                        {
                          scheduledDeparture: 50640,
                          serviceDay: 1798236000,
                          stop: { gtfsId: 'sofia:A1' },
                        },
                      ],
                    },
                  },
                  { trip: null },
                ],
              },
            ],
          },
        },
      }),
    );
    const planner = new OtpTripPlanner('http://planner', new FakeClock());
    await expect(planner.lineTrips('sofia:TM27', '2026-12-26')).resolves.toEqual([
      {
        id: 'sofia:T1',
        pattern: 'out',
        calls: [{ stopId: 'sofia:A1', at: new Date('2026-12-26T12:04:00Z') }],
      },
    ]);
    const { query, variables } = JSON.parse(String(fetch.mock.calls[0]![1]!.body));
    expect(query).toContain('tripsOnServiceDate(serviceDate: $day)');
    expect(variables).toEqual({ id: 'sofia:TM27', day: '2026-12-26', date: '20261226' });
  });
});
