import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { ListStopsQueryDto, StopsDto } from './stops.dto';
import { StopsService } from './stops.service';

@ApiTags('transit')
@Controller('stops')
export class StopsController {
  constructor(private readonly stops: StopsService) {}

  /**
   * Every bus and trolleybus stop in the timetable, for the map. The list
   * changes only with a new timetable, so the app keeps it. No sign-in needed.
   */
  @Get()
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad `locale`.' })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  listStops(@Query() query: ListStopsQueryDto): Promise<StopsDto> {
    return this.stops.list(query.locale);
  }
}
