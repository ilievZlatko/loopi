import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

/** The most one request can add or remove of a kind. More than a rider can save. */
const MOST = 500;

export enum SavedPlaceKind {
  Home = 'home',
  Work = 'work',
  School = 'school',
  Gym = 'gym',
  Other = 'other',
}

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** A place the rider saves or changes. Home, work, school and gym exist once each. */
export class PutSavedPlaceDto {
  /**
   * Chosen by the app, so that asking again changes nothing.
   * @example 01938a5e-7c2b-7d1e-9f3a-2b4c6d8e0f12
   */
  @IsUUID()
  id: string;

  @IsEnum(SavedPlaceKind)
  kind: SavedPlaceKind;

  /** The rider's label. For home, work, school and gym the app shows its own word. */
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name: string;

  /** Street and area. */
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  address?: string;

  /** @example 43.2047 */
  @IsLatitude()
  lat: number;

  /** @example 27.9105 */
  @IsLongitude()
  lon: number;
}

/** What the rider changed on this phone. Fields left out change nothing. */
export class ChangeSavedDto {
  /** Line ids, as `GET /lines` gives them. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @IsString({ each: true })
  add_lines?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @IsString({ each: true })
  remove_lines?: string[];

  /** Stop ids, as `GET /stops` gives them. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @IsString({ each: true })
  add_stops?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @IsString({ each: true })
  remove_stops?: string[];

  /** New places, and changed ones as they are now. A new home takes the place of the old one. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @ValidateNested({ each: true })
  @Type(() => PutSavedPlaceDto)
  put_places?: PutSavedPlaceDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MOST)
  @IsUUID(undefined, { each: true })
  remove_places?: string[];
}

export class SavedPlaceDto {
  /** @example 01938a5e-7c2b-7d1e-9f3a-2b4c6d8e0f12 */
  id: string;
  kind: SavedPlaceKind;
  /** The rider's label. For home, work, school and gym the app shows its own word. */
  name: string;
  /** Street and area. Can be empty. */
  address: string;
  /** @example 43.2047 */
  lat: number;
  /** @example 27.9105 */
  lon: number;
  /**
   * The city it is in, or the nearest one.
   * @example varna
   */
  city: string;
}

/** Everything the rider saved, in every city. The oldest first. */
export class SavedDto {
  /** @example ["varna:TASRUD_2"] */
  lines: string[];
  /** @example ["varna:1000"] */
  stops: string[];
  places: SavedPlaceDto[];
}
