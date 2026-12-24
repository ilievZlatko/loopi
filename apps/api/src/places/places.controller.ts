import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { ErrorDto } from '../common/error.dto';
import { PLACES_LIMIT } from '../common/rate-limits';
import { PlaceDto, PlacesDto, ReversePlaceDto, SearchPlacesDto } from './places.dto';
import { PlacesService } from './places.service';

const unavailable = {
  type: ErrorDto,
  description: '`geocoder_unavailable`: place search is down. Try again later.',
};
const rateLimited = { type: ErrorDto, description: '`rate_limited`: try again in a moment.' };

@ApiTags('places')
@Controller('places')
export class PlacesController {
  constructor(private readonly places: PlacesService) {}

  /**
   * Find addresses and places in a city as the rider types. A POST, so the
   * rider's position stays out of addresses and logs.
   */
  @Post('search')
  @HttpCode(HttpStatus.OK)
  @Throttle(PLACES_LIMIT)
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: `q` is not 2 to 100 characters, no `city`, or a bad point.',
  })
  @ApiServiceUnavailableResponse(unavailable)
  @ApiTooManyRequestsResponse(rateLimited)
  async searchPlaces(@Body() body: SearchPlacesDto): Promise<PlacesDto> {
    return { places: await this.places.search(body.q, body.city, body.locale, body.near) };
  }

  /** Name the place at a point, such as the pin in "Choose on map". */
  @Post('reverse')
  @HttpCode(HttpStatus.OK)
  @Throttle(PLACES_LIMIT)
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad point.' })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: '`place_not_found`: nothing named close by.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: '`outside_service_area`: the point is outside the cities Loopi serves.',
  })
  @ApiServiceUnavailableResponse(unavailable)
  @ApiTooManyRequestsResponse(rateLimited)
  reversePlace(@Body() body: ReversePlaceDto): Promise<PlaceDto> {
    return this.places.reverse({ lat: body.lat, lon: body.lon }, body.locale);
  }
}
