import { Module } from '@nestjs/common';

import { Clock } from '../common/clock';
import { CONFIG, type Config } from '../common/config';
import { CatalogueService } from './catalogue.service';
import { DeparturesController } from './departures.controller';
import { DeparturesService } from './departures.service';
import { FeedWatch } from './feed-watch';
import { JourneysController } from './journeys.controller';
import { JourneysService } from './journeys.service';
import { LinesController } from './lines.controller';
import { OtpTripPlanner } from './otp-planner';
import { StopsController } from './stops.controller';
import { StopsService } from './stops.service';
import { TimetableService } from './timetable.service';
import { TripPlanner } from './trip-planner';

/** Journey planning and the timetable's stops, lines and times. Owns no tables: all come from the trip planner. */
@Module({
  controllers: [DeparturesController, JourneysController, LinesController, StopsController],
  providers: [
    CatalogueService,
    DeparturesService,
    FeedWatch,
    JourneysService,
    StopsService,
    TimetableService,
    {
      provide: TripPlanner,
      inject: [CONFIG, Clock],
      useFactory: (c: Config, clock: Clock) => new OtpTripPlanner(c.LOOPI_OTP_URL, clock),
    },
  ],
  exports: [CatalogueService],
})
export class JourneysModule {}
