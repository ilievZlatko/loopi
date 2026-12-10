import { Transform } from 'class-transformer';
import {
  IsBase64,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export enum Locale {
  En = 'en',
  Bg = 'bg',
}

export enum Role {
  Rider = 'rider',
}

export class UserDto {
  /** @example 01938a5e-7c2b-7d1e-9f3a-2b4c6d8e0f12 */
  id: string;
  /** Null when a provider did not share a verified email. */
  email: string | null;
  display_name: string | null;
  role: Role;
  locale: Locale;
  created_at: Date;
  /** When the photo last changed; null without one. Read it from `GET /me/photo`. */
  photo_updated_at: Date | null;
}

export class DeviceDto {
  /**
   * The phone's Ed25519 public key, 32 bytes in base64url. It signs the
   * ticket QR frames; the secret key never leaves the phone.
   * @example 1JbjxP5Vf0XkxH4mAVTh6Yzp0Ii2E5lVpaSbzAN2ue8
   */
  @Matches(/^[A-Za-z0-9_-]{43}$/, { message: 'public_key must be 32 bytes in base64url' })
  public_key: string;
}

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** What the rider can change. Fields left out stay as they are. */
export class UpdateMeDto {
  /** 1 to 100 characters; null clears the name. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  display_name?: string | null;

  /** The language for emails and place names. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

/** A profile photo, already resized on the phone. */
export class PhotoDto {
  /** The image bytes in base64, at most 512 KB of image. */
  @IsBase64()
  @MaxLength(700_000)
  image: string;

  @IsIn(['image/jpeg', 'image/png'])
  content_type: 'image/jpeg' | 'image/png';
}
