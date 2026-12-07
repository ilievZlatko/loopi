import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { UserDto } from './user.dto';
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
}
