import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { Clock } from '../common/clock';
import { feedNotice } from './service-dates';
import { TripPlanner } from './trip-planner';

/** Warns in the API's log, at start-up, when the timetable feed is running out. */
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

  async check(): Promise<string | null> {
    try {
      const notice = feedNotice(await this.planner.serviceRange(), this.clock.now());
      if (notice) this.logger.warn(notice);
      return notice;
    } catch {
      return null;
    }
  }
}
