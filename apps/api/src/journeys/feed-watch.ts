import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { CITIES } from '../cities/cities';
import { Clock } from '../common/clock';
import { feedNotice } from './service-dates';
import { TripPlanner } from './trip-planner';

/** Warns in the API's log, at start-up, when a city's timetable is running out. */
@Injectable()
export class FeedWatch implements OnApplicationBootstrap {
  private readonly logger = new Logger('Timetable');

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  onApplicationBootstrap(): void {
    // Not awaited: start-up doesn't wait for OpenTripPlanner, which may be off.
    void this.check();
  }

  async check(): Promise<string[]> {
    const notices: string[] = [];
    for (const c of CITIES) {
      try {
        const range = await this.planner.serviceRange(c.id);
        const notice = feedNotice(c.names.en, range, this.clock.now(), c.timeZone);
        if (notice) notices.push(notice);
      } catch {
        // OpenTripPlanner is off, or its graph has no such city: requests say so.
      }
    }
    for (const notice of notices) this.logger.warn(notice);
    return notices;
  }
}
