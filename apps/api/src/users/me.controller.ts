import { Body, Controller, Get, HttpCode, HttpStatus, Put, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { DeviceDto, UserDto } from './user.dto';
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
