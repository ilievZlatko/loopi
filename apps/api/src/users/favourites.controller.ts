import { Controller, Delete, Get, Param, Put, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ErrorDto } from '../common/error.dto';
import { FavouritesDto } from './favourites.dto';
import { FavouritesService } from './favourites.service';

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
@Controller('me/favourites')
export class FavouritesController {
  constructor(private readonly favourites: FavouritesService) {}

  /** The rider's favourite lines and stops. */
  @Get()
  @ApiOkResponse({ type: FavouritesDto })
  listFavourites(@CurrentUser() principal: Principal): Promise<FavouritesDto> {
    return this.favourites.list(principal.userId);
  }

  /** Stars a line. Starring it again changes nothing. Answers with all favourites. */
  @Put('lines/:id')
  @ApiOkResponse({ type: FavouritesDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  @ApiConflictResponse({ type: ErrorDto, description: '`too_many_favourites`' })
  addFavouriteLine(
    @CurrentUser() principal: Principal,
    @Param('id') id: string,
  ): Promise<FavouritesDto> {
    return this.favourites.add(principal.userId, 'lines', id);
  }

  /** Unstars a line. Answers with all favourites. */
  @Delete('lines/:id')
  @ApiOkResponse({ type: FavouritesDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  removeFavouriteLine(
    @CurrentUser() principal: Principal,
    @Param('id') id: string,
  ): Promise<FavouritesDto> {
    return this.favourites.remove(principal.userId, 'lines', id);
  }

  /** Stars a stop. Starring it again changes nothing. Answers with all favourites. */
  @Put('stops/:id')
  @ApiOkResponse({ type: FavouritesDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  @ApiConflictResponse({ type: ErrorDto, description: '`too_many_favourites`' })
  addFavouriteStop(
    @CurrentUser() principal: Principal,
    @Param('id') id: string,
  ): Promise<FavouritesDto> {
    return this.favourites.add(principal.userId, 'stops', id);
  }

  /** Unstars a stop. Answers with all favourites. */
  @Delete('stops/:id')
  @ApiOkResponse({ type: FavouritesDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  removeFavouriteStop(
    @CurrentUser() principal: Principal,
    @Param('id') id: string,
  ): Promise<FavouritesDto> {
    return this.favourites.remove(principal.userId, 'stops', id);
  }
}
