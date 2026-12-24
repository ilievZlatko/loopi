import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { CitiesDto } from './cities.dto';
import { CitiesService } from './cities.service';

@ApiTags('transit')
@Controller('cities')
export class CitiesController {
  constructor(private readonly cities: CitiesService) {}

  /**
   * The cities Loopi serves, with where they are and the days their
   * timetables cover. No sign-in needed.
   */
  @Get()
  listCities(): Promise<CitiesDto> {
    return this.cities.list();
  }
}
