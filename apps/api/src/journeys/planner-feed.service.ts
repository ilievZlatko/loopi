import { Injectable } from '@nestjs/common';

import { city as cityOf, type CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import {
  encodeFeed,
  FULL_DATASET,
  type GtfsEntity,
  STOP_NO_DATA,
  TRIP_CANCELED,
} from '../live/gtfs-realtime';
import { LiveService } from '../live/live.service';
import { TripTimesService } from './trip-times.service';

/** The live delays, written for OpenTripPlanner, so plans take them into account. */
@Injectable()
export class PlannerFeedService {
  constructor(
    private readonly live: LiveService,
    private readonly tripTimes: TripTimesService,
    private readonly clock: Clock,
  ) {}

  /**
   * A GTFS-Realtime feed of what is fresh. When the city's feed stops, this one
   * is empty, which makes OpenTripPlanner forget the delays: on its own it would
   * keep the last ones. Each trip carries its service day, which Sofia's feed
   * leaves out: OpenTripPlanner would take today for a night bus of yesterday's.
   */
  async tripUpdates(cityId: CityId): Promise<Uint8Array> {
    const city = cityOf(cityId);
    const own = (id: string) => id.slice(cityId.length + 1);
    const runs = await this.tripTimes.runs(city, this.live.trips(cityId));
    const entity = [...runs.values()].map(({ trip, date, scheduled }): GtfsEntity => ({
      id: own(trip.id),
      tripUpdate: {
        trip: {
          tripId: own(trip.id),
          routeId: own(trip.lineId),
          startDate: date.replaceAll('-', ''),
          ...(trip.cancelled ? { scheduleRelationship: TRIP_CANCELED } : {}),
        },
        timestamp: seconds(trip.updatedAt),
        stopTimeUpdate: trip.cancelled
          ? []
          : trip.calls
              .filter((c) => scheduled.has(c.stopId))
              .map((c) =>
                c.at
                  ? {
                      stopId: own(c.stopId),
                      arrival: { time: seconds(c.at) },
                      departure: { time: seconds(c.at) },
                    }
                  : { stopId: own(c.stopId), scheduleRelationship: STOP_NO_DATA },
              ),
      },
    }));
    return encodeFeed({
      header: {
        gtfsRealtimeVersion: '2.0',
        incrementality: FULL_DATASET,
        timestamp: seconds(this.clock.now()),
      },
      entity,
    });
  }
}

const seconds = (at: Date) => Math.floor(at.getTime() / 1000);
