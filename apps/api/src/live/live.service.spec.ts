import { FakeLiveFeed } from '../../test/fakes';
import { CityId } from '../cities/cities';
import { FakeClock } from '../common/clock';
import { loadConfig } from '../common/config';
import { LiveLevel, TimeStatus } from './live.dto';
import { AlertEffect, type LiveAlert, type LiveTrip } from './live-feed';
import { LiveService } from './live.service';

const config = loadConfig({ LOOPI_DATABASE_URL: 'postgres://unused', LOOPI_LIVE: 'off' });
const minute = 60_000;

describe('LiveService', () => {
  let clock: FakeClock;
  let feed: FakeLiveFeed;
  let live: LiveService;
  const inMinutes = (n: number) => new Date(clock.now().getTime() + n * minute);
  const trip = (id: string, calls: [string, number | null][], more: Partial<LiveTrip> = {}) => ({
    id: `sofia:${id}`,
    lineId: 'sofia:A1',
    updatedAt: clock.now(),
    cancelled: false,
    calls: calls.map(([stop, n]) => ({
      stopId: `sofia:${stop}`,
      at: n === null ? null : inMinutes(n),
    })),
    ...more,
  });
  const bus = (tripId: string, lineId = 'sofia:A1') => ({
    id: `sofia:bus-${tripId}`,
    tripId: `sofia:${tripId}`,
    lineId,
    lat: 42.7,
    lon: 23.3,
    seenAt: clock.now(),
  });
  const leaves = (tripId: string, stop: string, scheduled: Date) =>
    live.stopTime(`sofia:${tripId}`, `sofia:${stop}`, scheduled);

  beforeEach(() => {
    clock = new FakeClock();
    feed = new FakeLiveFeed();
    feed.at = clock.now();
    live = new LiveService([feed], config, clock);
  });

  it('is live with a vehicle on the trip, and knows which stops it has passed', async () => {
    feed.tripList = [trip('t', [['b', 5]])];
    feed.vehicleList = [bus('t')];
    await live.refresh();
    expect(leaves('t', 'b', inMinutes(1))).toMatchObject({
      at: inMinutes(5),
      status: TimeStatus.Live,
      vehicle: { id: 'sofia:bus-t' },
    });
    expect(leaves('t', 'a', inMinutes(1))).toBeUndefined();
  });

  it('never calls the timetable live: without a vehicle a delay is estimated, no delay is nothing', async () => {
    feed.tripList = [
      trip('t', [
        ['a', 10],
        ['b', 15],
        ['c', null],
      ]),
    ];
    await live.refresh();
    expect(leaves('t', 'a', inMinutes(10))).toEqual({
      at: inMinutes(10),
      status: TimeStatus.Scheduled,
    });
    expect(leaves('t', 'b', inMinutes(12))).toEqual({
      at: inMinutes(15),
      status: TimeStatus.Estimated,
    });
    for (const stop of ['c', 'elsewhere'])
      expect(leaves('t', stop, inMinutes(20))).toMatchObject({ status: TimeStatus.Scheduled });
  });

  it('leaves tomorrow’s run of the same trip alone', async () => {
    feed.tripList = [trip('t', [['a', 5]]), trip('off', [], { cancelled: true })];
    feed.vehicleList = [bus('t')];
    await live.refresh();
    for (const id of ['t', 'off']) {
      expect(leaves(id, 'a', inMinutes(24 * 60))).toEqual({
        at: inMinutes(24 * 60),
        status: TimeStatus.Scheduled,
      });
    }
    expect(leaves('off', 'a', inMinutes(3))).toBeUndefined();
  });

  it('is back to the timetable after 90 seconds without news', async () => {
    feed.tripList = [trip('t', [['a', 5]])];
    feed.vehicleList = [bus('t')];
    await live.refresh();
    const planned = inMinutes(2);
    feed.error = new Error('down');
    clock.advance(90_000);
    await live.refresh();
    expect(leaves('t', 'a', planned)?.status).toBe(TimeStatus.Live);
    expect(live.isLive(CityId.Sofia)).toBe(true);
    clock.advance(1000);
    expect(leaves('t', 'a', planned)).toEqual({ at: planned, status: TimeStatus.Scheduled });
    expect(live.vehicles(CityId.Sofia)).toEqual([]);
    expect(live.trips(CityId.Sofia)).toEqual([]);
    expect(live.lineLevel('sofia:A1')).toBe(LiveLevel.None);
    expect(live.isLive(CityId.Sofia)).toBe(false);
  });

  it('turns off one silent trip or vehicle, or one from the future, while the rest goes on', async () => {
    const old = new Date(clock.now().getTime() - 91_000);
    feed.tripList = [trip('silent', [['a', 5]], { updatedAt: old }), trip('lost', [['a', 5]])];
    feed.vehicleList = [bus('silent'), { ...bus('lost'), seenAt: old }];
    await live.refresh();
    expect(leaves('silent', 'a', inMinutes(1))?.status).toBe(TimeStatus.Scheduled);
    expect(leaves('lost', 'a', inMinutes(1))?.status).toBe(TimeStatus.Estimated);
    feed.vehicleList = [{ ...bus('lost'), seenAt: inMinutes(60) }];
    await live.refresh();
    expect(live.vehicles(CityId.Sofia)).toEqual([]);
  });

  it('tells how live each line is', async () => {
    feed.tripList = [trip('t', [['a', 5]])];
    feed.vehicleList = [bus('other', 'sofia:A2')];
    await live.refresh();
    expect(live.lineLevel('sofia:A1')).toBe(LiveLevel.Full);
    expect(live.lineLevel('sofia:A2')).toBe(LiveLevel.Positions);
    expect(live.lineLevel('sofia:M1')).toBe(LiveLevel.None);
    expect(live.lineLevel('varna:9')).toBe(LiveLevel.None);
  });

  it('keeps notices for an hour, and drops those that are over', async () => {
    const alert = (id: string, start: number | null, end: number | null): LiveAlert => ({
      id,
      effect: AlertEffect.Other,
      lineIds: [],
      stopIds: [],
      periods: [
        {
          start: start === null ? null : inMinutes(start),
          end: end === null ? null : inMinutes(end),
        },
      ],
      texts: new Map([['bg', id]]),
      links: new Map(),
    });
    expect(live.alerts(CityId.Sofia)).toBeUndefined();
    feed.alertList = [alert('over', null, -1), alert('now', -5, 30), alert('later', 600, null)];
    await live.refresh();
    expect(live.alerts(CityId.Sofia)?.map((a) => a.id)).toEqual(['now', 'later']);
    clock.advance(31 * minute);
    expect(live.alerts(CityId.Sofia)?.map((a) => a.id)).toEqual(['later']);
    clock.advance(30 * minute);
    expect(live.alerts(CityId.Sofia)).toBeUndefined();
    expect(live.alerts(CityId.Varna)).toBeUndefined();
  });
});
