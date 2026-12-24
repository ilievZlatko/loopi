import { Module } from '@nestjs/common';

import { AlarmsModule } from '../alarms/alarms.module';
import { Clock } from '../common/clock';
import { CONFIG, type Config } from '../common/config';
import { LiveModule } from '../live/live.module';
import { AlertsController } from './alerts.controller';
import { AlertsService } from './alerts.service';
import { CatalogueService } from './catalogue.service';
import { DeparturesController } from './departures.controller';
import { DeparturesService } from './departures.service';
import { DataWatch } from './data-watch';
import { JourneysController } from './journeys.controller';
import { JourneysService } from './journeys.service';
import { LinesController } from './lines.controller';
import { OtpTripPlanner } from './otp-planner';
import { PlannerFeedController } from './planner-feed.controller';
import { PlannerFeedService } from './planner-feed.service';
import { StopsController } from './stops.controller';
import { StopsService } from './stops.service';
import { TimetableService } from './timetable.service';
import { TripPlanner } from './trip-planner';
import { TripTimesService } from './trip-times.service';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';

/**
 * Journey planning, and the stops, lines, times, vehicles and notices. Owns no
 * tables: they come from the trip planner, with the `live` module's news put beside them.
 */
@Module({
  imports: [AlarmsModule, LiveModule],
  controllers: [
    AlertsController,
    DeparturesController,
    JourneysController,
    LinesController,
    PlannerFeedController,
    StopsController,
    VehiclesController,
  ],
  providers: [
    AlertsService,
    CatalogueService,
    DeparturesService,
    DataWatch,
    JourneysService,
    PlannerFeedService,
    StopsService,
    TimetableService,
    TripTimesService,
    VehiclesService,
    {
      provide: TripPlanner,
      inject: [CONFIG, Clock],
      useFactory: (c: Config, clock: Clock) => new OtpTripPlanner(c.LOOPI_OTP_URL, clock),
    },
  ],
  exports: [CatalogueService],
})
export class JourneysModule {}
