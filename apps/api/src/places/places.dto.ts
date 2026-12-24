import { Transform, Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, Length, ValidateNested } from 'class-validator';

import { CityId } from '../cities/cities';
import { PointDto } from '../common/point.dto';
import { Locale } from '../users/user.dto';

export class SearchPlacesDto {
  /** What the rider typed: 2 to 100 characters. @example Морска градина */
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  q: string;

  /** Only places in this city, from `GET /cities`. */
  @IsEnum(CityId)
  city: CityId;

  /** Rank places near this point first. */
  @IsOptional()
  @ValidateNested()
  @Type(() => PointDto)
  near?: PointDto;

  /** Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class ReversePlaceDto extends PointDto {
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
