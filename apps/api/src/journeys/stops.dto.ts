import { IsEnum, IsOptional } from 'class-validator';

import { CityId } from '../cities/cities';
import { Locale } from '../users/user.dto';

export class ListStopsQueryDto {
  /** The city, from `GET /cities`. */
  @IsEnum(CityId)
  city: CityId;

  /** The language for stop names. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class StopDto {
  /** The stop's ID, which starts with its city. @example varna:1000 */
  id: string;
  /** @example Devnya */
  name: string;
  /** @example 43.24562 */
  lat: number;
  /** @example 27.85674 */
  lon: number;
}

export class StopsDto {
  stops: StopDto[];
}
