import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

import { CityId } from '../cities/cities';
import { PointDto } from '../common/point.dto';
import { LiveLevel, TimeStatus } from '../live/live.dto';
import { Locale } from '../users/user.dto';
import { LineMode, LocaleQueryDto } from './lines.dto';
import { StopDto } from './stops.dto';

export class LineVehiclesQueryDto extends LocaleQueryDto {
  /** Only the vehicles going this way (a direction's `id`). */
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  direction?: 0 | 1;
}

export class NearbyVehiclesQueryDto extends PointDto {
  /** How far around the point to look. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(5000)
  radius_meters: number = 1500;

  /** The language for names. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class VehicleDto {
  /** Keeps its marker on the map. A `live` one's works with `GET /vehicles/{id}`. @example sofia:A7059 */
  id: string;
  /**
   * `live` is a real position. Otherwise it is only where the timetable says
   * a vehicle should be: never show it as a live one.
   */
  status: TimeStatus;
  /** When the vehicle reported this position. Null when it isn't `live`. */
  seen_at: Date | null;
  trip_id: string;
  line_id: string;
  /** The line number. @example 9 */
  line: string;
  mode: LineMode;
  /** @example #326B00 */
  color: string;
  /** Readable on `color`. @example #FFFFFF */
  text_color: string;
  /** Which way it goes: a direction's `id` from the line. */
  direction: number;
  /** Where the trip ends. @example Republika */
  to: string;
  /** @example 43.2051 */
  lat: number;
  /** @example 27.9112 */
  lon: number;
  /** Degrees clockwise from north, or null when it can't be told. @example 45 */
  heading: number | null;
  /** The next stop it reaches. Null when we don't know. */
  next_stop: StopDto | null;
  /** When it's expected there. */
  next_at: Date | null;
  /** The timetable's own time there. */
  next_scheduled_at: Date | null;
}

export class LineVehiclesDto {
  /** The moment the positions are for. */
  at: Date;
  /** What live data the line has. With `none` the vehicles are where the timetable puts them. */
  live: LiveLevel;
  /**
   * True when the vehicles come from the same weekday in the timetable's
   * nearest week, because it doesn't cover today. Show them as old.
   */
  timetable_estimated: boolean;
  vehicles: VehicleDto[];
}

export class NearbyVehiclesDto {
  city: CityId;
  /** The moment the positions are for. */
  at: Date;
  /** False when the city has no live positions now: an empty list then says nothing about the streets. */
  live: boolean;
  /** Only `live` ones, the nearest first. */
  vehicles: VehicleDto[];
}

export class VehicleStopDto extends StopDto {
  /** When it leaves. */
  time: Date;
  /** The timetable's own time. */
  scheduled_time: Date;
  status: TimeStatus;
}

export class VehicleDetailDto {
  /** The moment the answer is for. */
  at: Date;
  vehicle: VehicleDto;
  /** The stops still ahead, in order. */
  stops: VehicleStopDto[];
}
