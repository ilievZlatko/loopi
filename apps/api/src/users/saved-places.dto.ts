import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export enum SavedPlaceKind {
  Home = 'home',
  Work = 'work',
  School = 'school',
  Gym = 'gym',
  Other = 'other',
}

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class SavedPlaceDto {
  /** @example 01938a5e-7c2b-7d1e-9f3a-2b4c6d8e0f12 */
  id: string;
  kind: SavedPlaceKind;
  /** The rider's label. For home, work, school and gym the app shows its own word. */
  name: string;
  /** Street and area. */
  address: string;
  /** @example 43.2047 */
  lat: number;
  /** @example 27.9105 */
  lon: number;
}

/** A new saved place. Home, work, school and gym can each be saved once. */
export class CreateSavedPlaceDto {
  @IsEnum(SavedPlaceKind)
  kind: SavedPlaceKind;

  /** 1 to 60 characters. */
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  address?: string;

  @IsLatitude()
  lat: number;

  @IsLongitude()
  lon: number;
}

/** Changes to a saved place. Fields left out stay as they are. */
export class UpdateSavedPlaceDto {
  @IsOptional()
  @IsEnum(SavedPlaceKind)
  kind?: SavedPlaceKind;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(200)
  address?: string;

  @IsOptional()
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @IsLongitude()
  lon?: number;
}
