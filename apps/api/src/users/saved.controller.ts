import { Body, Controller, Get, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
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
import { ChangeSavedDto, SavedDto } from './saved.dto';
import { SavedService } from './saved.service';

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
@Controller('me/saved')
export class SavedController {
  constructor(private readonly saved: SavedService) {}

  /** The rider's saved lines, stops and places. */
  @Get()
  @ApiOkResponse({ type: SavedDto })
  listSaved(@CurrentUser() principal: Principal): Promise<SavedDto> {
    return this.saved.list(principal.userId);
  }

  /**
   * Makes a phone's changes, all of them or none, and answers with everything
   * saved. The same request again changes nothing more.
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: SavedDto })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`' })
  @ApiConflictResponse({ type: ErrorDto, description: '`too_many_saved`' })
  changeSaved(
    @CurrentUser() principal: Principal,
    @Body() body: ChangeSavedDto,
  ): Promise<SavedDto> {
    return this.saved.change(principal.userId, body);
  }
}
