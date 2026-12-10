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

@ApiTags('transit')
@Controller('lines')
export class LinesController {
  constructor(private readonly timetable: TimetableService) {}

  /** Every bus and trolleybus line, in number order (screen 13). No sign-in needed. */
  @Get()
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad `locale`.' })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  listLines(@Query() query: ListLinesQueryDto): Promise<LinesDto> {
    return this.timetable.lines(query.locale);
  }

  /**
   * A line's directions and stops, with how often it runs on a day
   * (screen 14). No sign-in needed.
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
}
