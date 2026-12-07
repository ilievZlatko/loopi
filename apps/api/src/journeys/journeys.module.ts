import { Module } from '@nestjs/common';

import { Clock } from '../common/clock';
import { CONFIG, type Config } from '../common/config';
import { JourneysController } from './journeys.controller';
import { JourneysService } from './journeys.service';
import { OtpTripPlanner } from './otp-planner';
import { TripPlanner } from './trip-planner';

/** Journey planning. Owns no tables: journeys come from the trip planner. */
@Module({
  controllers: [JourneysController],
  providers: [
    JourneysService,
    {
      provide: TripPlanner,
      inject: [CONFIG, Clock],
      useFactory: (c: Config, clock: Clock) => new OtpTripPlanner(c.LOOPI_OTP_URL, clock),
    },
  ],
  exports: [JourneysService],
})
export class JourneysModule {}
