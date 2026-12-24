import { Injectable } from '@nestjs/common';

import { CatalogueService } from '../journeys/catalogue.service';
import { localDate } from '../journeys/service-dates';
import { LiveService } from '../live/live.service';
import { CITIES, type City } from './cities';
import type { CitiesDto, CityDto } from './cities.dto';

/** The cities, with the days their timetables cover. */
@Injectable()
export class CitiesService {
  constructor(
    private readonly catalogue: CatalogueService,
    private readonly live: LiveService,
  ) {}

  async list(): Promise<CitiesDto> {
    return { cities: await Promise.all(CITIES.map((c) => this.toDto(c))) };
  }

  private async toDto(c: City): Promise<CityDto> {
    // The list has to open the app even while the timetable service is down.
    const range = await this.catalogue.serviceRange(c.id).catch(() => null);
    return {
      id: c.id,
      names: c.names,
      area: {
        min_lat: c.area.minLat,
        min_lon: c.area.minLon,
        max_lat: c.area.maxLat,
        max_lon: c.area.maxLon,
      },
      center: c.center,
      time_zone: c.timeZone,
      timetable: range && {
        first_day: localDate(range.start, c.timeZone),
        last_day: localDate(new Date(range.end.getTime() - 1), c.timeZone),
      },
      live: this.live.isLive(c.id),
      credit: c.credit,
    };
  }
}
