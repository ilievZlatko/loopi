import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { ErrorDto } from '../common/error.dto';
import { LocaleQueryDto } from './lines.dto';
import { NearbyVehiclesDto, NearbyVehiclesQueryDto, VehicleDetailDto } from './vehicles.dto';
import { VehiclesService } from './vehicles.service';

@ApiTags('transit')
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  /**
   * The live vehicles around a point, for the map. A POST, so the rider's
   * position stays out of addresses and logs. It isn't stored. No sign-in needed.
   */
  @Post('nearby')
  @HttpCode(HttpStatus.OK)
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a bad point, `radius_meters` or `locale`.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: '`outside_service_area`: the point is outside the cities Loopi serves.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  findNearbyVehicles(@Body() body: NearbyVehiclesQueryDto): Promise<NearbyVehiclesDto> {
    const { lat, lon, radius_meters, locale } = body;
    return this.vehicles.nearby({ lat, lon }, radius_meters, locale);
  }

  /**
   * One live vehicle and when it reaches each stop ahead, for following it.
   * No sign-in needed.
   */
  @Get(':id')
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad `locale`.' })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: '`vehicle_not_found`: unknown, or not heard from for 90 seconds.',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`planner_unavailable`: the timetable service is down. Try again later.',
  })
  getVehicle(@Param('id') id: string, @Query() query: LocaleQueryDto): Promise<VehicleDetailDto> {
    return this.vehicles.one(id, query.locale);
  }
}
