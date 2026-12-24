import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';

import { AlarmsService } from '../alarms/alarms.service';
import { CITIES, type City, city as cityOf } from '../cities/cities';
import { Clock } from '../common/clock';
import { LiveService } from '../live/live.service';
import { localDate, timetableNotice, utcOffsetMs } from './service-dates';
import { PlannerUnavailableError, TripPlanner } from './trip-planner';
import { TripTimesService } from './trip-times.service';

const EVERY_MS = 60_000;
/** A restart or a missed read is no reason to wake anyone. */
const PATIENCE_MS = 5 * 60_000;
const DAY_MS = 24 * 60 * 60_000;
/** Timetables are renewed every night, so this is a few nights in a row without. */
const OLD_AFTER_DAYS = 3;
/** The hours a city always has vehicles on the street. At night an empty feed is right. */
const SERVICE_HOURS = { from: 6, to: 23 };

/**
 * Watches the data Loopi lives on, and raises an alarm when the timetables get
 * old or run out, the planner doesn't answer, or a live feed goes silent. Riders
 * then get timetable or estimated times, which look fine: nobody would notice.
 */
@Injectable()
export class DataWatch implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger('Alarm');
  private timer?: NodeJS.Timeout;
  private stopped = false;

  constructor(
    private readonly alarms: AlarmsService,
    private readonly planner: TripPlanner,
    private readonly live: LiveService,
    private readonly tripTimes: TripTimesService,
    private readonly clock: Clock,
  ) {}

  onApplicationBootstrap(): void {
    // Not awaited: start-up doesn't wait for OpenTripPlanner, which may be off.
    void this.keepWatching();
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  async check(): Promise<void> {
    const planning = await this.checkPlanner();
    if (planning) for (const city of CITIES) await this.checkTimetable(city);
    for (const id of this.live.cities()) await this.checkLive(cityOf(id), planning);
  }

  /** Whether the planner answers, and has timetables from the last few nights. */
  private async checkPlanner(): Promise<boolean> {
    let renewed: string;
    try {
      renewed = await this.planner.renewedOn();
    } catch (error) {
      if (!(error instanceof PlannerUnavailableError)) throw error;
      await this.alarms.raise('planner', {
        text: `No plans, lines or timetables: ${error.message}.`,
        afterMs: PATIENCE_MS,
      });
      return false;
    }
    await this.alarms.clear('planner', 'OpenTripPlanner answers again.');

    const today = localDate(this.clock.now(), CITIES[0]!.timeZone);
    const days = Math.round((Date.parse(today) - Date.parse(renewed)) / DAY_MS);
    if (days >= OLD_AFTER_DAYS)
      await this.alarms.raise('renewal', {
        text: `The timetables were last renewed ${days} days ago, on ${renewed}.`,
      });
    else await this.alarms.clear('renewal', 'The timetables are renewed again.');
    return true;
  }

  private async checkTimetable(city: City): Promise<void> {
    const key = `timetable ${city.id}`;
    const name = city.names.en;
    try {
      const range = await this.planner.serviceRange(city.id);
      const notice = timetableNotice(name, range, this.clock.now(), city.timeZone);
      if (notice) await this.alarms.raise(key, notice);
      else await this.alarms.clear(key, `${name} has a newer timetable.`);
    } catch (error) {
      if (!(error instanceof PlannerUnavailableError)) throw error;
      await this.alarms.raise(key, {
        text: `${name} has no times: ${error.message}.`,
        stage: 'none',
        afterMs: PATIENCE_MS,
      });
    }
  }

  private async checkLive(city: City, planning: boolean): Promise<void> {
    const silent = `live ${city.id}`;
    const unknown = `live trips ${city.id}`;
    const name = city.names.en;
    const now = this.clock.now();
    const hour = new Date(now.getTime() + utcOffsetMs(now, city.timeZone)).getUTCHours();
    if (hour < SERVICE_HOURS.from || hour >= SERVICE_HOURS.to) {
      this.alarms.pause(silent);
      this.alarms.pause(unknown);
      return;
    }

    const trips = this.live.trips(city.id);
    if (trips.length === 0 || this.live.vehicles(city.id).length === 0) {
      const missing = trips.length === 0 ? 'expected times' : 'vehicles';
      await this.alarms.raise(silent, {
        text: `${name}'s live feed has no fresh ${missing}. Riders see the timetable's times.`,
        afterMs: PATIENCE_MS,
      });
      return;
    }
    await this.alarms.clear(silent, `${name}'s live feed is back.`);

    // A live trip is matched to the timetable by its id. With an old timetable
    // the ids can differ, and everything would silently stop being live.
    if (!planning) return;
    const matched = (await this.tripTimes.runs(city, trips)).size;
    if (matched < trips.length / 2)
      await this.alarms.raise(unknown, {
        text: `Only ${matched} of ${name}'s ${trips.length} live trips are in the timetable we have, so most times aren't live.`,
        // Longer than an unknown trip is remembered, which is when a new timetable counts.
        afterMs: 3 * PATIENCE_MS,
      });
    else await this.alarms.clear(unknown, `${name}'s live trips are in the timetable again.`);
  }

  private async keepWatching(): Promise<void> {
    try {
      await this.check();
    } catch (error) {
      this.logger.error(`The data can't be checked: ${(error as Error).message}`);
    }
    if (this.stopped) return;
    this.timer = setTimeout(() => void this.keepWatching(), EVERY_MS);
  }
}
