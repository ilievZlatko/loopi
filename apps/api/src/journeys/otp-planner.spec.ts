import { type OtpLeg, toLeg } from './otp-planner';

const ride = (mode: string, more: Partial<OtpLeg> = {}): OtpLeg => ({
  mode,
  transitLeg: true,
  distance: 900,
  headsign: 'ОБЕЛЯ',
  start: { scheduledTime: '2026-12-24T10:00:00+02:00' },
  end: { scheduledTime: '2026-12-24T10:05:00+02:00' },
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
    expect(walk.line).toBeUndefined();
    expect(walk.headsign).toBeUndefined();
  });

  it('falls back to the sign when the last stop is not known', () => {
    expect(toLeg(ride('BUS', { trip: null })).headsign).toEqual({ name: 'ОБЕЛЯ' });
  });
});
