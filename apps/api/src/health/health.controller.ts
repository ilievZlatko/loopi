import { Controller, Get, HttpStatus, Inject } from '@nestjs/common';
import { ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';

import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { DATABASE, type Database } from '../database/database';
import { HealthDto } from './health.dto';

@ApiTags('system')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  /** Check that the API is running and can reach its database. */
  @Get()
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`unavailable`: the database can’t be reached.',
  })
  async getHealth(): Promise<HealthDto> {
    try {
      await this.db.execute(sql`select 1`);
    } catch {
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'unavailable',
        'The API can’t reach its database.',
      );
    }
    return { status: 'ok' };
  }
}
