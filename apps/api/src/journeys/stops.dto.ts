import { IsEnum, IsOptional } from 'class-validator';

import { Locale } from '../users/user.dto';

export class ListStopsQueryDto {
  /** The language for stop names. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class StopDto {
  /** The timetable's stop ID. @example 1:1000 */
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
