import { decodePolyline, headingAt, placeStops, vehicleAt } from './vehicles';

const stop = (id: string, lat: number, lon: number) => ({ id, name: id, lat, lon });
// Three stops due north of each other, about 1.1 km apart.
const a = stop('a', 43.2, 27.9);
const b = stop('b', 43.21, 27.9);
const c = stop('c', 43.22, 27.9);
const pattern = { stops: [a, b, c] };
const at = (minute: number) => new Date(`2026-12-07T10:${String(minute).padStart(2, '0')}:00Z`);
const trip = {
  id: 't',
  pattern: 'p',
  calls: [a, b, c].map((s, i) => ({ stopId: s.id, at: at(i * 4) })),
};

describe('decodePolyline', () => {
  it('reads Google’s example', () => {
    expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]);
  });
});

describe('headingAt', () => {
  // North to b, then back down the same street to c.
  const back = stop('c', 43.2, 27.9001);
  const path = placeStops([a, b, back]);

  it('is the way the street runs between the stops around the vehicle', () => {
    expect(headingAt(path, { lat: 43.205, lon: 27.9 }, 1)).toBe(0);
    expect(headingAt(path, { lat: 43.205, lon: 27.9 }, 2)).toBe(180);
  });

  it('can be told before the first stop', () => {
    expect(headingAt(path, { lat: 43.2, lon: 27.9 }, 0)).toBe(0);
  });

  it('can’t be told on another street', () => {
    expect(headingAt(path, { lat: 43.205, lon: 27.91 }, 1)).toBeNull();
  });
});

describe('vehicleAt', () => {
  const path = placeStops(pattern.stops);

  it('is halfway between two stops halfway between their times', () => {
    const v = vehicleAt(trip, pattern, path, at(2))!;
    expect(v.lat).toBeCloseTo(43.205, 4);
    expect(v.lon).toBeCloseTo(27.9, 4);
    expect(v.nextStop).toBe(1);
    // Heading north.
    expect(v.heading).toBe(0);
  });

  it('moves on to the next stretch after a stop', () => {
    const v = vehicleAt(trip, pattern, path, at(5))!;
    expect(v.nextStop).toBe(2);
    expect(v.lat).toBeCloseTo(43.2125, 4);
  });

  it('is not on the map before the trip leaves or once it has arrived', () => {
    expect(vehicleAt(trip, pattern, path, new Date(at(0).getTime() - 1))).toBeUndefined();
    expect(vehicleAt(trip, pattern, path, at(8))).toBeUndefined();
  });

  it('skips a trip whose calls don’t match the pattern', () => {
    expect(
      vehicleAt({ ...trip, calls: trip.calls.slice(1) }, pattern, path, at(5)),
    ).toBeUndefined();
  });

  it('follows the street when the pattern has a shape', () => {
    // East from a, then north to b: the bus goes round the corner, not straight.
    const corner: [number, number] = [27.91, 43.2];
    const encode = (points: [number, number][]) => {
      let out = '';
      let pLat = 0;
      let pLon = 0;
      const enc = (v: number) => {
        let n = v < 0 ? ~(v << 1) : v << 1;
        let s = '';
        while (n >= 0x20) {
          s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
          n >>= 5;
        }
        return s + String.fromCharCode(n + 63);
      };
      for (const [lon, lat] of points) {
        const la = Math.round(lat * 1e5);
        const lo = Math.round(lon * 1e5);
        out += enc(la - pLat) + enc(lo - pLon);
        pLat = la;
        pLon = lo;
      }
      return out;
    };
    const shape = encode([[a.lon, a.lat], corner, [27.91, 43.21], [b.lon, b.lat]]);
    const twoStops = { stops: [a, b] };
    const v = vehicleAt(
      { id: 't', pattern: 'p', calls: [a, b].map((s, i) => ({ stopId: s.id, at: at(i * 10) })) },
      twoStops,
      placeStops(twoStops.stops, shape),
      at(1),
    )!;
    // Early on it's on the first, eastward stretch: still at a's latitude.
    expect(v.lat).toBeCloseTo(43.2, 4);
    expect(v.lon).toBeGreaterThan(27.9);
    expect(v.heading).toBe(90);
  });
});
