import { Module } from '@nestjs/common';

import { city, CityId } from '../cities/cities';
import { GtfsRealtimeFeed } from './gtfs-realtime-feed';
import { LIVE_FEEDS } from './live-feed';
import { LiveService } from './live.service';

const SOFIA = 'https://gtfs.sofiatraffic.bg/api/v1';

/**
 * The cities' live feeds: positions, expected times and notices. Owns no
 * tables: the latest of each is in memory. It knows ids only; the `journeys`
 * module puts names and timetable times to them.
 *
 * A city gets its adapter here once we may use its source (project-scope.md, section 2).
 */
@Module({
  providers: [
    LiveService,
    {
      provide: LIVE_FEEDS,
      useFactory: () => [
        new GtfsRealtimeFeed(city(CityId.Sofia), {
          trips: `${SOFIA}/trip-updates`,
          vehicles: `${SOFIA}/vehicle-positions`,
          alerts: `${SOFIA}/alerts`,
        }),
      ],
    },
  ],
  exports: [LiveService],
})
export class LiveModule {}
