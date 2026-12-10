import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { DeviceDto, UpdateMeDto, UserDto } from './user.dto';
import { UsersService } from './users.service';

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@Controller('me')
export class MeController {
  constructor(private readonly users: UsersService) {}

  /** The signed-in user. */
  @Get()
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async getMe(@CurrentUser() principal: Principal): Promise<UserDto> {
    const user = await this.users.get(principal.userId);
    if (!user) throw ApiError.unauthorized();
    return UsersService.toDto(user);
  }

  /** Changes the rider's name or language. */
  @Patch()
  @ApiOkResponse({ type: UserDto })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: a name too long or empty.',
  })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async updateMe(@CurrentUser() principal: Principal, @Body() body: UpdateMeDto): Promise<UserDto> {
    const user = await this.users.update(principal.userId, {
      displayName: body.display_name,
      locale: body.locale,
    });
    if (!user) throw ApiError.unauthorized();
    return UsersService.toDto(user);
  }

  /**
   * Deletes the account for good: sign-in methods, sessions, tickets and
   * shares not yet claimed. Payments stay as records without a name.
   */
  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deleted. The tokens no longer work.' })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async deleteMe(@CurrentUser() principal: Principal): Promise<void> {
    await this.users.delete(principal.userId);
  }

  /**
   * Registers this phone's key for ticket QR codes. Tickets activated from
   * now on are issued to it; an earlier phone's key is replaced.
   */
  @Put('device')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Registered.' })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: not a 32-byte key.' })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async putDevice(@CurrentUser() principal: Principal, @Body() body: DeviceDto): Promise<void> {
    await this.users.setDevice(principal.userId, body.public_key);
  }
}
