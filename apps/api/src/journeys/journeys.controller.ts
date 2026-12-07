import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { ErrorDto } from '../common/error.dto';
import { JourneysDto, PlanJourneysDto } from './journeys.dto';
import { JourneysService } from './journeys.service';

@ApiTags('journeys')
@UseGuards(ThrottlerGuard)
@Controller('journeys')
export class JourneysController {
  constructor(private readonly journeys: JourneysService) {}

  /**
   * Find journeys from A to B by bus, trolleybus and on foot. Guests can plan
   * too, so no sign-in is needed.
   */
  @Post('plan')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a field is missing or malformed.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: '`outside_service_area`: A or B is outside the area the timetable covers.',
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
