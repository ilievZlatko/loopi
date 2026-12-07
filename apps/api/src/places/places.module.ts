import { Module } from '@nestjs/common';

import { CONFIG, type Config } from '../common/config';
import { Geocoder } from './geocoder';
import { PhotonGeocoder } from './photon-geocoder';
import { PlacesController } from './places.controller';
import { PlacesService } from './places.service';

/** Place search and reverse lookup. Owns no tables. */
@Module({
  controllers: [PlacesController],
  providers: [
    PlacesService,
    {
      provide: Geocoder,
      inject: [CONFIG],
      useFactory: (c: Config) => new PhotonGeocoder(c.LOOPI_PHOTON_URL),
    },
  ],
  exports: [PlacesService],
})
export class PlacesModule {}
