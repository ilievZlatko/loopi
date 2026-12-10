import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { StopDeparturesDto, StopDeparturesQueryDto } from './lines.dto';
import { ListStopsQueryDto, StopsDto } from './stops.dto';
import { StopsService } from './stops.service';
import { TimetableService } from './timetable.service';

@ApiTags('transit')
@Controller('stops')
export class StopsController {
  constructor(
    private readonly stops: StopsService,
    private readonly timetable: TimetableService,
  ) {}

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

  /**
   * A stop's departures for a whole service day, past ones included
   * (screens 14, 14b and 15), and the lines that call there. Narrow them to
   * one line and direction with `line` and `direction`. No sign-in needed.
   */
  @Get(':id/departures')
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a bad `locale`, `date` or `direction`.',
  })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`stop_not_found`.' })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  listStopDepartures(
    @Param('id') id: string,
    @Query() query: StopDeparturesQueryDto,
  ): Promise<StopDeparturesDto> {
    return this.timetable.stopDepartures(id, query, query.locale);
  }
}
