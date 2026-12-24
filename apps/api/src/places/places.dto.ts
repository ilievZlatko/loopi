import { Transform, Type } from 'class-transformer';
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString, Length } from 'class-validator';

import { CityId } from '../cities/cities';
import { Locale } from '../users/user.dto';

export class SearchPlacesQueryDto {
  /** What the rider typed: 2 to 100 characters. @example Морска градина */
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  q: string;

  /** Only places in this city, from `GET /cities`. */
  @IsEnum(CityId)
  city: CityId;

  /** Rank places near this point first. Give with `lon`. */
  @IsOptional()
  @Type(() => Number)
  @IsLatitude()
  lat?: number;

  @IsOptional()
  @Type(() => Number)
  @IsLongitude()
  lon?: number;

  /** Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class ReversePlaceQueryDto {
  @Type(() => Number)
  @IsLatitude()
  lat: number;

  @Type(() => Number)
  @IsLongitude()
  lon: number;

  /** Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class PlaceDto {
  /** Stable for the same place. @example W:38862723 */
  id: string;
  /** The place's name, or its street and number. @example Морска градина */
  name: string;
  /** The rest of the address. Empty when there's nothing to add. @example Приморски, Варна */
  address: string;
  lat: number;
  lon: number;
}

export class PlacesDto {
  places: PlaceDto[];
}
