import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { ErrorDto } from '../common/error.dto';
import {
  AuthProvidersDto,
  ForgotPasswordDto,
  LoginDto,
  OAuthProvider,
  ProviderSignInDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  SessionDto,
} from './auth.dto';
import { AuthService } from './auth.service';

const minute = 60_000;
const rateLimited = {
  type: ErrorDto,
  description: '`rate_limited`: try again after `Retry-After` seconds.',
  headers: { 'Retry-After': { description: 'Seconds to wait.', schema: { type: 'integer' } } },
};
const badRequest = {
  type: ErrorDto,
  description: '`invalid_request`: a field is missing or malformed.',
};

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** List the sign-in methods this server has turned on. */
  @Get('providers')
  getAuthProviders(): AuthProvidersDto {
    return {
      email: true,
      google: this.auth.providerEnabled(OAuthProvider.Google),
      apple: this.auth.providerEnabled(OAuthProvider.Apple),
    };
  }

  /** Create an account with an email and a password. */
  @Post('register')
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description:
      '`invalid_request` (bad email or body) or `weak_password` (not 8 to 128 characters).',
  })
  @ApiConflictResponse({
    type: ErrorDto,
    description: '`email_taken`: this email already has an account.',
  })
  @ApiTooManyRequestsResponse(rateLimited)
  register(@Body() body: RegisterDto): Promise<SessionDto> {
    return this.auth.register({
      email: body.email,
      password: body.password,
      displayName: body.display_name,
      locale: body.locale,
    });
  }

  /**
   * Sign in with an email and a password. A wrong password and an unknown
   * email get the same answer. After 10 wrong passwords in a row the account
   * is locked for 15 minutes (`rate_limited`).
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: minute } })
  @ApiBadRequestResponse(badRequest)
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: '`invalid_credentials`: the email or password is wrong.',
  })
  @ApiTooManyRequestsResponse(rateLimited)
  login(@Body() body: LoginDto): Promise<SessionDto> {
    return this.auth.login(body.email, body.password);
  }

  /**
   * Email a 6-digit code for a new password. Unknown emails get the same
   * answer; at most one email a minute per account.
   */
  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiBadRequestResponse(badRequest)
  @ApiServiceUnavailableResponse({
    type: ErrorDto,
    description: '`mail_unavailable`: this server sends no emails.',
  })
  @ApiTooManyRequestsResponse(rateLimited)
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<void> {
    await this.auth.requestPasswordReset(body.email);
  }

  /** Set a new password with the emailed code. Signs the user in and ends their other sessions. */
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: minute } })
  @ApiBadRequestResponse({
    type: ErrorDto,
    description:
      '`invalid_request`, `weak_password`, or `code_invalid` (wrong, expired or used up).',
  })
  @ApiTooManyRequestsResponse(rateLimited)
  resetPassword(@Body() body: ResetPasswordDto): Promise<SessionDto> {
    return this.auth.resetPassword(body.email, body.code, body.password);
  }

  /** Sign in with a Google or Apple ID token. */
  @Post('oauth/:provider')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: minute } })
  @ApiParam({ name: 'provider', enum: OAuthProvider, enumName: 'OAuthProvider' })
  @ApiBadRequestResponse(badRequest)
  @ApiUnauthorizedResponse({
    type: ErrorDto,
    description: '`token_invalid`: the ID token failed verification.',
  })
  @ApiNotFoundResponse({
    type: ErrorDto,
    description: '`provider_disabled`: this provider is not set up.',
  })
  @ApiTooManyRequestsResponse(rateLimited)
  signInWithProvider(
    @Param('provider', new ParseEnumPipe(OAuthProvider)) provider: OAuthProvider,
    @Body() body: ProviderSignInDto,
  ): Promise<SessionDto> {
    return this.auth.signInWithProvider(provider, {
      idToken: body.id_token,
      nonce: body.nonce,
      displayName: body.display_name,
      locale: body.locale,
    });
  }

  /**
   * Swap a refresh token for a new session. Each token works once. When the
   * answer got lost, ask again with the same token within a day; presenting a
   * used one otherwise ends the session.
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiBadRequestResponse(badRequest)
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`token_invalid`: sign in again.' })
  refreshSession(@Body() body: RefreshTokenDto): Promise<SessionDto> {
    return this.auth.refresh(body.refresh_token);
  }

  /** End the session the refresh token belongs to. Unknown tokens also get 204. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBadRequestResponse(badRequest)
  async logout(@Body() body: RefreshTokenDto): Promise<void> {
    await this.auth.logout(body.refresh_token);
  }
}
