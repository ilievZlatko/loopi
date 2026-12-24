import { Module } from '@nestjs/common';

import { JourneysModule } from '../journeys/journeys.module';
import { LiveModule } from '../live/live.module';
import { CitiesController } from './cities.controller';
import { CitiesService } from './cities.service';

/**
 * The list of cities. Owns no tables: they are settings in `cities.ts`, which
 * other modules read directly for a point's or an id's city.
 */
@Module({
  imports: [JourneysModule, LiveModule],
  controllers: [CitiesController],
  providers: [CitiesService],
})
export class CitiesModule {}
