import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { feedName } from './feed-names';
import type { StopsDto } from './stops.dto';
import { type PlannerStop, PlannerUnavailableError, TripPlanner } from './trip-planner';

/** Stops change only with a new timetable, so the list is kept for an hour. */
const TTL_MS = 60 * 60_000;

/** The timetable's stops, for the map. */
@Injectable()
export class StopsService {
  private readonly logger = new Logger('Stops');
  private cache?: { stops: PlannerStop[]; fetchedAt: number };

  constructor(
    private readonly planner: TripPlanner,
    private readonly clock: Clock,
  ) {}

  async list(locale: Locale = Locale.Bg): Promise<StopsDto> {
    const stops = await this.all();
    return {
      stops: stops.map((s) => ({
        id: s.id,
        name: feedName(s.name, locale),
        lat: s.lat,
        lon: s.lon,
      })),
    };
  }

  private async all(): Promise<PlannerStop[]> {
    const now = this.clock.now().getTime();
    if (this.cache && now - this.cache.fetchedAt < TTL_MS) return this.cache.stops;
    try {
      const stops = await this.planner.stops();
      this.cache = { stops, fetchedAt: now };
      return stops;
    } catch (error) {
      if (error instanceof PlannerUnavailableError) {
        this.logger.warn(error.message);
        throw new ApiError(
          HttpStatus.SERVICE_UNAVAILABLE,
          'planner_unavailable',
          'Stops are not available right now.',
        );
      }
      throw error;
    }
  }
}
