import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { ErrorDto } from '../common/error.dto';
import { PLANNING_LIMIT } from '../common/rate-limits';
import { JourneysDto, PlanJourneysDto } from './journeys.dto';
import { JourneysService } from './journeys.service';

@ApiTags('journeys')
@Controller('journeys')
export class JourneysController {
  constructor(private readonly journeys: JourneysService) {}

  /**
   * Find journeys from A to B in one city, by public transport and on foot.
   * No sign-in needed.
   */
  @Post('plan')
  @HttpCode(HttpStatus.OK)
  @Throttle(PLANNING_LIMIT)
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a field is missing or malformed.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description:
      '`outside_service_area`: A or B is outside the cities Loopi serves. `different_cities`: A and B are in two cities.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the trip planner is down. Try again later.',
  })
  @ApiTooManyRequestsResponse({ type: ErrorDto, description: '`rate_limited`.' })
  planJourneys(@Body() body: PlanJourneysDto): Promise<JourneysDto> {
    return this.journeys.plan(body);
  }
}
