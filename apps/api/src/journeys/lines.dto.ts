import { Type } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

import { CityId } from '../cities/cities';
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
}

export class LinesDto {
  /** In number order: 9 before 10, 31 before 31A. A bus, a trolleybus and a tram can share a number. */
  lines: LineSummaryDto[];
}

export class LineStopDto extends StopDto {
  /** Minutes from the first stop on the day's first trip. Null when nothing runs that day. */
  minutes: number | null;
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
  /** False when the timetable doesn't cover the day: there are no times to show. */
  in_timetable: boolean;
  /** One or two: a line that loops has one. */
  directions: LineDirectionDto[];
}

export class DepartureDto {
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
  time: Date;
}

export class StopDeparturesDto {
  stop: StopDto;
  /** @example 2026-12-10 */
  date: string;
  /** False when the timetable doesn't cover the day. */
  in_timetable: boolean;
  /** Every line that calls here on any day, in number order. */
  lines: LineSummaryDto[];
  /** The whole service day in time order, past ones included. A trip's last stop isn't a departure. */
  departures: DepartureDto[];
}

export class LineVehiclesQueryDto extends LocaleQueryDto {
  /** Only the buses going this way (a direction's `id`). */
  @IsOptional()
  @Type(() => Number)
  @IsIn([0, 1])
  direction?: 0 | 1;
}

/** Where one bus should be by the timetable. Not live: a late bus isn't shown late. */
export class ScheduledVehicleDto {
  /** Stays the same for one trip while it runs, to keep its marker. @example out 2026-12-10T06:00:00.000Z */
  id: string;
  /** Which way it goes: a direction's `id` from the line. */
  direction: number;
  /** @example 43.2051 */
  lat: number;
  /** @example 27.9112 */
  lon: number;
  /** Degrees clockwise from north, or null when it can't be told. @example 45 */
  heading: number | null;
  /** The next stop it reaches. */
  next_stop: StopDto;
  /** When it's due there. */
  next_at: Date;
}

export class LineVehiclesDto {
  /** The moment the positions are for. */
  at: Date;
  /** False when the timetable doesn't cover today: there are no buses to show. */
  in_timetable: boolean;
  vehicles: ScheduledVehicleDto[];
}
