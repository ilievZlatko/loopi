import { ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { CityId } from '../cities/cities';
import { PointDto } from '../common/point.dto';
import { LiveLevel, TimeStatus } from '../live/live.dto';
import { Locale } from '../users/user.dto';
import { StopDto } from './stops.dto';

export enum LineMode {
  Metro = 'metro',
  Tram = 'tram',
  Trolleybus = 'trolleybus',
  Bus = 'bus',
  /** A kind Loopi doesn't know yet. */
  Other = 'other',
}

export class LocaleQueryDto {
  /** The language for names. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class ListLinesQueryDto extends LocaleQueryDto {
  /** The city, from `GET /cities`. */
  @IsEnum(CityId)
  city: CityId;
}

export class TimetableQueryDto extends LocaleQueryDto {
  /** The service day, in the city's own time. Defaults to today. @example 2026-12-10 */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { message: 'date must be YYYY-MM-DD' })
  date?: string;
}

export class StopDeparturesQueryDto extends TimetableQueryDto {
  /** Only this line's departures. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  line?: string;

  /** With `line`: only the departures going this way (a direction's `id`). */
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  direction?: 0 | 1;
}

export class NextDeparturesQueryDto extends OmitType(StopDeparturesQueryDto, ['date']) {
  /** How many departures. */
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  limit: number = 10;
}

export class NearbyDeparturesQueryDto extends PointDto {
  /** How many stops, the nearest ones. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  stops: number = 5;

  /** How many departures from each stop. */
  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  limit: number = 5;

  /** The language for names. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;
}

export class LineSummaryDto {
  /** The line's ID, which starts with its city. @example varna:TASRUD_5 */
  id: string;
  /** The line number. @example 9 */
  name: string;
  mode: LineMode;
  /** The line's colour in the timetable, or a neutral one where it has none. @example #326B00 */
  color: string;
  /** Readable on `color`. @example #FFFFFF */
  text_color: string;
  /** Where the line starts. @example Railway Station */
  from: string;
  /** Where the line ends. For a line that loops, the stop farthest from its start. @example Republika */
  to: string;
  /** What live data it has right now. A line that isn't running has none. */
  live: LiveLevel;
}

export class LinesDto {
  /** In number order: 9 before 10, 31 before 31A. A bus, a trolleybus and a tram can share a number. */
  lines: LineSummaryDto[];
}

export class LineStopTimeDto {
  /** The trip's ID. @example varna:TASRUD_1_183518_1_1 */
  trip_id: string;
  /** When it leaves; at the last stop, when it arrives. `status` says how we know. */
  time: Date;
  /** The timetable's own time. */
  scheduled_time: Date;
  status: TimeStatus;
}

export class LineStopDto extends StopDto {
  /** Minutes from the first stop on the day's first trip. Null when nothing runs that day. */
  minutes: number | null;
  /** The day's first time here. Null when nothing runs. */
  first_at: Date | null;
  /** The day's last time here. */
  last_at: Date | null;
  /**
   * With today's day: the next two times here, the soonest first. Late in the
   * evening they can be tomorrow's. Empty for another day.
   */
  next: LineStopTimeDto[];
}

export class LineDirectionDto {
  /** Pass as `direction` for a stop's departures. */
  id: number;
  /** The last stop. @example Republika */
  to: string;
  /** The main route's stops in order. Short turns use some of them. */
  stops: LineStopDto[];
  /** The main route's path as an encoded polyline (precision 5), for drawing it on a map. Null when the timetable has none. */
  shape: string | null;
  /** Trips that day. */
  trips: number;
  /** The usual minutes between departures from the first stop that day. Null for fewer than two. */
  every_minutes: number | null;
  /** The day's first departure from the first stop. Null when nothing runs. */
  first_departure: Date | null;
  /** The day's last departure from the first stop. */
  last_departure: Date | null;
}

export class LineDetailDto {
  line: LineSummaryDto;
  /** The service day shown. @example 2026-12-10 */
  date: string;
  /**
   * True when the timetable doesn't cover the day: the times come from the same
   * weekday in its nearest week. Show them as old.
   */
  timetable_estimated: boolean;
  /** One or two: a line that loops has one. */
  directions: LineDirectionDto[];
}

export class DepartureDto {
  /** The trip's ID. With `timetable_estimated` it can be a trip of an earlier week. @example varna:TASRUD_1_183518_1_1 */
  trip_id: string;
  line_id: string;
  /** The line number. @example 9 */
  line: string;
  mode: LineMode;
  /** @example #326B00 */
  color: string;
  /** Readable on `color`. @example #FFFFFF */
  text_color: string;
  /** The line direction's `id`. */
  direction: number;
  /** Where this trip ends. @example Republika */
  to: string;
  /** When it leaves. `status` says how we know. */
  time: Date;
  /** The timetable's own time: with a `live` or `estimated` time, the difference is how late it is. */
  scheduled_time: Date;
  status: TimeStatus;
  /** The vehicle to follow with `GET /vehicles/{id}`. Only with a `live` time. @example sofia:A7059 */
  vehicle_id: string | null;
  /** When the vehicle was last heard from. Over 90 seconds ago it's no longer live. */
  seen_at: Date | null;
}

export class StopDeparturesDto {
  stop: StopDto;
  /** @example 2026-12-10 */
  date: string;
  /**
   * True when the timetable doesn't cover the day: the times come from the same
   * weekday in its nearest week. Show them as old.
   */
  timetable_estimated: boolean;
  /** Every line that calls here on any day, in number order. */
  lines: LineSummaryDto[];
  /** The whole service day in time order, past ones included. A trip's last stop isn't a departure. */
  departures: DepartureDto[];
}

export class NextDeparturesDto {
  stop: StopDto;
  /** The moment the list is for. */
  at: Date;
  /**
   * True when any of these times comes from an earlier week, because the
   * timetable has ended. Show them as old.
   */
  timetable_estimated: boolean;
  /** The soonest first, within the next 24 hours. A trip's last stop isn't a departure. */
  departures: DepartureDto[];
}

export class NearbyStopDto {
  stop: StopDto;
  /** From the point to the stop, in a straight line. @example 180 */
  distance_meters: number;
  /** The soonest first, within the next 24 hours. */
  departures: DepartureDto[];
}

export class NearbyDeparturesDto {
  city: CityId;
  /** The moment the lists are for. */
  at: Date;
  /**
   * True when any of these times comes from an earlier week, because the
   * timetable has ended. Show them as old.
   */
  timetable_estimated: boolean;
  /** The nearest first. Stops where every trip ends are left out. */
  stops: NearbyStopDto[];
}
