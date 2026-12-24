import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { DeparturesService } from './departures.service';
import { NearbyDeparturesDto, NearbyDeparturesQueryDto } from './lines.dto';

@ApiTags('transit')
@Controller('departures')
export class DeparturesController {
  constructor(private readonly departures: DeparturesService) {}

  /**
   * The nearest stops with what leaves them next. A POST, so the rider's
   * position stays out of addresses and logs. It isn't stored. No sign-in needed.
   */
  @Post('nearby')
  @HttpCode(HttpStatus.OK)
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a bad point, `stops`, `limit` or `locale`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: '`outside_service_area`: the point is outside the cities Loopi serves.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  findNearbyDepartures(@Body() body: NearbyDeparturesQueryDto): Promise<NearbyDeparturesDto> {
    const { lat, lon, stops, limit, locale } = body;
    return this.departures.nearby({ lat, lon }, { stops, limit }, locale);
  }
}
