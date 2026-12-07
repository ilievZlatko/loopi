import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { HealthDto } from './health.dto';

@ApiTags('system')
@Controller('health')
export class HealthController {
  /** Check that the API is running. */
  @Get()
  getHealth(): HealthDto {
    return { status: 'ok' };
  }
}
