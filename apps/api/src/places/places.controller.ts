import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { ErrorDto } from '../common/error.dto';
import { PlaceDto, PlacesDto, ReversePlaceQueryDto, SearchPlacesQueryDto } from './places.dto';
import { PlacesService } from './places.service';

const unavailable = {
  type: ErrorDto,
  description: '`geocoder_unavailable`: place search is down. Try again later.',
};
const rateLimited = { type: ErrorDto, description: '`rate_limited`: try again in a moment.' };

@ApiTags('places')
@UseGuards(ThrottlerGuard)
@Controller('places')
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  /** Find addresses and places in Varna as the rider types. */
  @Get('search')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: `q` is not 2 to 100 characters.',
  })
  @ApiServiceUnavailableResponse(unavailable)
  @ApiTooManyRequestsResponse(rateLimited)
  async searchPlaces(@Query() query: SearchPlacesQueryDto): Promise<PlacesDto> {
    const near =
      query.lat !== undefined && query.lon !== undefined
        ? { lat: query.lat, lon: query.lon }
        : undefined;
    return { places: await this.places.search(query.q, query.locale, near) };
  }

  /** Name the place at a point, such as the pin in "Choose on map". */
  @Get('reverse')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad point.' })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: '`place_not_found`: nothing named close by.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: '`outside_service_area`: the point is outside the area Loopi serves.',
  })
  @ApiServiceUnavailableResponse(unavailable)
  @ApiTooManyRequestsResponse(rateLimited)
  reversePlace(@Query() query: ReversePlaceQueryDto): Promise<PlaceDto> {
    return this.places.reverse({ lat: query.lat, lon: query.lon }, query.locale);
  }
}
