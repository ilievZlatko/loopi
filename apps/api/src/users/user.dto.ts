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
