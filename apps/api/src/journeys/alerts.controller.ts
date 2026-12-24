import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { AlertsDto, ListAlertsQueryDto } from './alerts.dto';
import { AlertsService } from './alerts.service';

@ApiTags('transit')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  /**
   * A city's notices about changes to its lines and stops, in its own words.
   * No sign-in needed.
   */
  @Get()
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: no `city`, or a bad `city` or `locale`.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  listAlerts(@Query() query: ListAlertsQueryDto): Promise<AlertsDto> {
    return this.alerts.list(query.city, query.locale);
  }
}
