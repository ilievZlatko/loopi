import { Logger } from '@nestjs/common';

import { FakeLiveFeed, FakeTripPlanner } from '../../test/fakes';
import { MemoryAlarmSender } from '../alarms/alarm-sender';
import { AlarmsService } from '../alarms/alarms.service';
import { CityId } from '../cities/cities';
import { FakeClock } from '../common/clock';
import { loadConfig } from '../common/config';
import { LiveService } from '../live/live.service';
import { CatalogueService } from './catalogue.service';
import { DataWatch } from './data-watch';
import { PlannerUnavailableError } from './trip-planner';
import { TripTimesService } from './trip-times.service';

const minute = 60_000;
const config = loadConfig({ LOOPI_DATABASE_URL: 'postgres://unused' });

beforeAll(() => Logger.overrideLogger(false));

describe('DataWatch', () => {
  let clock: FakeClock;
  let planner: FakeTripPlanner;
  let feed: FakeLiveFeed;
  let live: LiveService;
  let sender: MemoryAlarmSender;
  let watch: DataWatch;

  const setTo = (iso: string) => clock.advance(Date.parse(iso) - clock.now().getTime());
  /** Checks every minute, with the live feed read just before unless it is silent. */
  const pass = async (minutes: number, { silent = false } = {}) => {
    for (let i = 0; i < minutes; i++) {
      clock.advance(minute);
      if (!silent) {
        feed.at = clock.now();
        feed.tripList = feed.tripList.map((t) => ({ ...t, updatedAt: clock.now() }));
        feed.vehicleList = feed.vehicleList.map((v) => ({ ...v, seenAt: clock.now() }));
        await live.refresh();
      }
      await watch.check();
    }
  };

  beforeEach(() => {
    clock = new FakeClock(new Date('2026-12-07T10:00:00Z')); // midday in Sofia
    planner = new FakeTripPlanner();
    planner.range = {
      start: new Date('2026-12-07T00:00:00+02:00'),
      end: new Date('2027-12-07T00:00:00+02:00'),
    };
    planner.times.set('sofia:t', { pattern: 'p', calls: [{ stopId: 'sofia:a', seconds: 43200 }] });
    feed = new FakeLiveFeed();
    feed.tripList = [
      { id: 'sofia:t', lineId: 'sofia:A1', updatedAt: clock.now(), cancelled: false, calls: [] },
    ];
    feed.vehicleList = [
      {
        id: 'sofia:v',
        tripId: 'sofia:t',
        lineId: 'sofia:A1',
        lat: 42.7,
        lon: 23.3,
        seenAt: clock.now(),
      },
    ];
    live = new LiveService([feed], config, clock);
    sender = new MemoryAlarmSender();
    const tripTimes = new TripTimesService(new CatalogueService(planner, clock), clock);
    watch = new DataWatch(new AlarmsService(sender, clock), planner, live, tripTimes, clock);
  });

  it('says nothing while all is well', async () => {
    await pass(30);
    expect(sender.sent).toEqual([]);
  });

  it('tells when a live feed is silent for five minutes, and when it is back', async () => {
    await pass(1);
    // Two minutes until what we have is no longer fresh, then five of patience.
    await pass(6, { silent: true });
    expect(sender.sent).toEqual([]);
    await pass(3, { silent: true });
    expect(sender.sent).toEqual([
      "Loopi: Sofia's live feed has no fresh expected times. Riders see the timetable's times.",
    ]);
    await pass(2);
    expect(sender.sent[1]).toBe("Loopi: Sofia's live feed is back.");
    expect(sender.sent).toHaveLength(2);
  });

  it('notices a feed that answers without any vehicles', async () => {
    feed.vehicleList = [];
    await pass(7);
    expect(sender.sent).toEqual([expect.stringContaining('no fresh vehicles')]);
  });

  it('lets a feed be silent at night, and gives it time in the morning', async () => {
    setTo('2026-12-07T22:57:00+02:00');
    await pass(30, { silent: true });
    setTo('2026-12-08T05:58:00+02:00');
    planner.renewed = '2026-12-08';
    await pass(5, { silent: true });
    expect(sender.sent).toEqual([]);
    await pass(4, { silent: true });
    expect(sender.sent).toHaveLength(1);
  });

  it('tells when live trips are no longer in the timetable', async () => {
    planner.times.clear();
    await pass(14);
    expect(sender.sent).toEqual([]);
    await pass(3);
    expect(sender.sent).toEqual([
      expect.stringContaining("Only 0 of Sofia's 1 live trips are in the timetable"),
    ]);
  });

  it('tells when no night renewed the timetables', async () => {
    planner.renewed = '2026-12-05';
    await pass(1);
    expect(sender.sent).toEqual([]);
    planner.renewed = '2026-12-04';
    await pass(2);
    expect(sender.sent).toEqual([
      'Loopi: The timetables were last renewed 3 days ago, on 2026-12-04.',
    ]);
    planner.renewed = '2026-12-07';
    await pass(1);
    expect(sender.sent[1]).toBe('Loopi: The timetables are renewed again.');
  });

  it('tells about a timetable that ends, again when it has ended, and about the newer one', async () => {
    planner.ranges.set(CityId.Varna, {
      start: new Date('2026-08-13T00:00:00+03:00'),
      end: new Date('2027-01-01T00:00:00+02:00'),
    });
    setTo('2026-12-31T12:00:00+02:00');
    planner.renewed = '2026-12-31';
    await pass(2);
    setTo('2027-01-01T12:00:00+02:00');
    await pass(2);
    planner.ranges.clear();
    await pass(2);
    expect(sender.sent).toEqual([
      expect.stringMatching(/Varna's timetable ends on 31 Dec 2026, in 1 day\./),
      expect.stringMatching(/Varna's timetable ended on 31 Dec 2026\./),
      'Loopi: Varna has a newer timetable.',
    ]);
  });

  it('tells once when the planner is down, not once for every city', async () => {
    planner.error = new PlannerUnavailableError('OpenTripPlanner did not answer');
    await pass(10);
    expect(sender.sent).toEqual([
      'Loopi: No plans, lines or timetables: OpenTripPlanner did not answer.',
    ]);
    planner.error = undefined;
    await pass(1);
    expect(sender.sent[1]).toBe('Loopi: OpenTripPlanner answers again.');
  });
});
