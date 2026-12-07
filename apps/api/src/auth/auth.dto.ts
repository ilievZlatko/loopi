import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { Locale, UserDto } from '../users/user.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export enum OAuthProvider {
  Google = 'google',
  Apple = 'apple',
}

export class RegisterDto {
  /** @example rider@example.com */
  @IsString()
  @MaxLength(254)
  email: string;

  /** 8 to 128 characters. */
  @IsString()
  @MaxLength(128)
  password: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  display_name?: string;

  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class LoginDto {
  /** @example rider@example.com */
  @IsString()
  @MaxLength(254)
  email: string;

  @IsString()
  @MaxLength(128)
  password: string;
}

export class ForgotPasswordDto {
  /** @example rider@example.com */
  @IsString()
  @MaxLength(254)
  email: string;
}

export class ResetPasswordDto {
  /** @example rider@example.com */
  @IsString()
  @MaxLength(254)
  email: string;

  /** The 6 digits from the email. @example 042917 */
  @IsString()
  @Matches(/^[0-9]{6}$/)
  code: string;

  /** The new password: 8 to 128 characters. */
  @IsString()
  @MaxLength(128)
  password: string;
}

export class ProviderSignInDto {
  /** The ID token (JWT) the provider's SDK returned. */
  @IsString()
  @MaxLength(8192)
  id_token: string;

  /** The raw nonce the app made for this sign-in. Required for Apple, whose token carries its SHA-256 hash. */
  @IsOptional()
  @IsString()
  @MaxLength(256)
  nonce?: string;

  /** Apple sends the name to the app only on the first sign-in. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  display_name?: string;

  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class RefreshTokenDto {
  @IsString()
  @MaxLength(256)
  refresh_token: string;
}

export class SessionDto {
  access_token: string;
  access_token_expires_at: Date;
  refresh_token: string;
  refresh_token_expires_at: Date;
  user: UserDto;
  /** True when this sign-in created the account. */
  is_new_user: boolean;
}

export class AuthProvidersDto {
  email: boolean;
  google: boolean;
  apple: boolean;
}
