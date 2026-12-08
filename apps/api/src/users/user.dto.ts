import { Matches } from 'class-validator';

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
