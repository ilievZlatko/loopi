import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import {
  LineDetailDto,
  LinesDto,
  LineVehiclesDto,
  LineVehiclesQueryDto,
  ListLinesQueryDto,
  TimetableQueryDto,
} from './lines.dto';
import { TimetableService } from './timetable.service';

@ApiTags('transit')
@Controller('lines')
export class LinesController {
  constructor(private readonly timetable: TimetableService) {}

  /** A city's bus and trolleybus lines, in number order. No sign-in needed. */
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
   * Where the line's buses should be right now, by the timetable.
   * Not live positions: a late bus isn't shown late. No sign-in needed.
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
    return this.timetable.vehicles(id, query.direction, query.locale);
  }
}
