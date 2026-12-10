import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { CreateSavedPlaceDto, SavedPlaceDto, UpdateSavedPlaceDto } from './saved-places.dto';
import { SavedPlacesService } from './saved-places.service';

const uuid = new ParseUUIDPipe({ exceptionFactory: () => ApiError.invalidRequest() });

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
@Controller('me/places')
export class SavedPlacesController {
  constructor(private readonly places: SavedPlacesService) {}

  /** The rider's saved places: home, school and gym first, then their own. */
  @Get()
  @ApiOkResponse({ type: [SavedPlaceDto] })
  listSavedPlaces(@CurrentUser() principal: Principal): Promise<SavedPlaceDto[]> {
    return this.places.list(principal.userId);
  }

  /** Saves a place. */
  @Post()
  @ApiCreatedResponse({ type: SavedPlaceDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  @ApiConflictResponse({
    type: ErrorDto,
    description: '`place_kind_taken`: home, school or gym is already saved. `too_many_places`.',
  })
  createSavedPlace(
    @CurrentUser() principal: Principal,
    @Body() body: CreateSavedPlaceDto,
  ): Promise<SavedPlaceDto> {
    return this.places.create(principal.userId, body);
  }

  /** Changes a saved place. */
  @Patch(':id')
  @ApiOkResponse({ type: SavedPlaceDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`place_not_found`' })
  @ApiConflictResponse({ type: ErrorDto, description: '`place_kind_taken`' })
  updateSavedPlace(
    @CurrentUser() principal: Principal,
    @Param('id', uuid) id: string,
    @Body() body: UpdateSavedPlaceDto,
  ): Promise<SavedPlaceDto> {
    return this.places.update(principal.userId, id, body);
  }

  /** Deletes a saved place. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deleted.' })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`place_not_found`' })
  async deleteSavedPlace(
    @CurrentUser() principal: Principal,
    @Param('id', uuid) id: string,
  ): Promise<void> {
    await this.places.delete(principal.userId, id);
  }
}
