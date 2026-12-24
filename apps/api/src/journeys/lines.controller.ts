import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { LineDetailDto, LinesDto, ListLinesQueryDto, TimetableQueryDto } from './lines.dto';
import { TimetableService } from './timetable.service';
import { LineVehiclesDto, LineVehiclesQueryDto } from './vehicles.dto';
import { VehiclesService } from './vehicles.service';

@ApiTags('transit')
@Controller('lines')
export class LinesController {
  constructor(
    private readonly timetable: TimetableService,
    private readonly vehicles: VehiclesService,
  ) {}

  /** A city's lines, in number order. No sign-in needed. */
  @Get()
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: no `city`, or a bad `city` or `locale`.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  listLines(@Query() query: ListLinesQueryDto): Promise<LinesDto> {
    return this.timetable.lines(query.city, query.locale);
  }

  /**
   * A line's directions and stops, with how often it runs on a day.
   * No sign-in needed.
   */
  @Get(':id')
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a bad `locale` or `date`.',
  })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`line_not_found`.' })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  getLine(@Param('id') id: string, @Query() query: TimetableQueryDto): Promise<LineDetailDto> {
    return this.timetable.line(id, query.date, query.locale);
  }

  /**
   * The line's vehicles right now: real positions where it has live data, else
   * where the timetable says they should be. `status` tells which. No sign-in needed.
   */
  @Get(':id/vehicles')
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a bad `locale` or `direction`.',
  })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`line_not_found`.' })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  getLineVehicles(
    @Param('id') id: string,
    @Query() query: LineVehiclesQueryDto,
  ): Promise<LineVehiclesDto> {
    return this.vehicles.onLine(id, query.direction, query.locale);
  }
}
