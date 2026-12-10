import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Put,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiProduces,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { DeviceDto, PhotoDto, UpdateMeDto, UserDto } from './user.dto';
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

  /** The rider's photo. Only its owner can read it. */
  @Get('photo')
  @ApiProduces('image/jpeg', 'image/png')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`photo_not_found`: no photo yet.' })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async getPhoto(@CurrentUser() principal: Principal): Promise<StreamableFile> {
    const photo = await this.users.photo(principal.userId);
    if (!photo) {
      throw new ApiError(HttpStatus.NOT_FOUND, 'photo_not_found', 'No photo yet.');
    }
    return new StreamableFile(photo.image, {
      type: photo.contentType,
      length: photo.image.length,
    });
  }

  /** Sets the rider's photo, resized on the phone. */
  @Put('photo')
  @ApiOkResponse({ type: UserDto })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description: '`invalid_request`: not base64, too big, or not a JPEG or PNG.',
  })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async putPhoto(@CurrentUser() principal: Principal, @Body() body: PhotoDto): Promise<UserDto> {
    const image = Buffer.from(body.image, 'base64');
    if (image.length === 0 || image.length > 512 * 1024 || !looksLike(image, body.content_type)) {
      throw ApiError.invalidRequest('The photo must be a JPEG or PNG of at most 512 KB.');
    }
    const user = await this.users.setPhoto(principal.userId, image, body.content_type);
    if (!user) throw ApiError.unauthorized();
    return UsersService.toDto(user);
  }

  /** Removes the rider's photo; the avatar shows initials again. */
  @Delete('photo')
  @ApiOkResponse({ type: UserDto })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in again.' })
  async deletePhoto(@CurrentUser() principal: Principal): Promise<UserDto> {
    const user = await this.users.removePhoto(principal.userId);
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

/** Checks the file starts the way a JPEG or PNG does. */
function looksLike(image: Buffer, type: 'image/jpeg' | 'image/png'): boolean {
  if (type === 'image/jpeg') return image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  return image.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
}
