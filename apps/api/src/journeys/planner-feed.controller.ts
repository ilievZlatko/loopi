import { timingSafeEqual } from 'node:crypto';

import {
  Controller,
  Get,
  Header,
  HttpStatus,
  Inject,
  Param,
  ParseEnumPipe,
  Req,
  StreamableFile,
} from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Request } from 'express';

import { CityId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { CONFIG, type Config } from '../common/config';
import { PlannerFeedService } from './planner-feed.service';

/**
 * The delays for OpenTripPlanner (deploy/otp/router-config.json). Not for apps:
 * it isn't in the contract, and only OpenTripPlanner may read it, because a city's
 * feed isn't ours to publish.
 */
@ApiExcludeController()
@Controller('internal')
export class PlannerFeedController {
  constructor(
    private readonly feed: PlannerFeedService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  @Get(':city/trip-updates')
  @Header('Content-Type', 'application/x-protobuf')
  @Header('Cache-Control', 'no-store')
  async tripUpdates(
    @Param('city', new ParseEnumPipe(CityId, { exceptionFactory: () => notFound() })) city: CityId,
    @Req() request: Request,
  ): Promise<StreamableFile> {
    if (!mayRead(request, this.config.LOOPI_FEED_TOKEN)) throw notFound();
    return new StreamableFile(await this.feed.tripUpdates(city));
  }
}

/** As if it weren't there. */
const notFound = () => new ApiError(HttpStatus.NOT_FOUND, 'not_found', 'There is nothing here.');

/** With the token, or without one set, straight from this machine and not through a proxy. */
function mayRead(request: Request, token: string | undefined): boolean {
  if (token) {
    const given = Buffer.from(request.headers.authorization ?? '');
    const expected = Buffer.from(`Bearer ${token}`);
    return given.length === expected.length && timingSafeEqual(given, expected);
  }
  const from = request.socket.remoteAddress ?? '';
  const local = from === '::1' || from.replace('::ffff:', '').startsWith('127.');
  return local && request.headers['x-forwarded-for'] === undefined;
}
