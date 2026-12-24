import { Type } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsISO8601,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

import { Locale } from '../users/user.dto';

export class PointDto {
  /** @example 43.2045 */
  @IsLatitude()
  lat: number;

  /** @example 27.91 */
  @IsLongitude()
  lon: number;
}

export enum TimeMode {
  /** Leave at `time`. */
  Depart = 'depart',
  /** Arrive by `time`. */
  Arrive = 'arrive',
}

export class PlanJourneysDto {
  @IsDefined()
  @ValidateNested()
  @Type(() => PointDto)
  from: PointDto;

  @IsDefined()
  @ValidateNested()
  @Type(() => PointDto)
  to: PointDto;

  /** When to leave, or to arrive by. Now when left out. @example 2026-12-08T07:00:00Z */
  @IsOptional()
  @IsISO8601({ strict: true })
  time?: string;

  /** Whether `time` is when to leave or when to arrive by. Defaults to `depart`. */
  @IsOptional()
  @IsEnum(TimeMode)
  time_mode?: TimeMode;

  /** The language for stop names and headsigns. Defaults to `bg`. */
  @IsOptional()
  @IsEnum(Locale)
  locale?: Locale;

  /** `next_page` from an earlier answer, for later departures. */
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  page?: string;
}

export enum LegMode {
  Walk = 'walk',
  Metro = 'metro',
  Tram = 'tram',
  Trolleybus = 'trolleybus',
  Bus = 'bus',
  /** A ride of a kind Loopi doesn't know yet. */
  Other = 'other',
}

export class LegPlaceDto {
  /** The stop's name. Null for the rider's own start and end points. */
  name: string | null;
  lat: number;
  lon: number;
}

export class LineDto {
  /** The line number. @example 31 */
  name: string;
  /** The line's colour. @example #5C8B00 */
  color: string;
  /** A text colour that reads on `color`. @example #FFFFFF */
  text_color: string;
}

export class LegDto {
  mode: LegMode;
  departure_time: Date;
  arrival_time: Date;
  duration_seconds: number;
  distance_meters: number;
  from: LegPlaceDto;
  to: LegPlaceDto;
  /** The line. Only on rides. */
  line?: LineDto;
  /** Where the trip ends. Only on rides. @example Виница */
  headsign?: string;
  /** The stops passed between `from` and `to`. Empty on walks. */
  stops: LegPlaceDto[];
  /** The leg's path as an encoded polyline (precision 5). */
  geometry: string;
}

export class JourneyDto {
  departure_time: Date;
  arrival_time: Date;
  duration_seconds: number;
  /** Changes between rides. */
  transfers: number;
  walk_distance_meters: number;
  walk_seconds: number;
  /** The most convenient journey: the first in the list. */
  best: boolean;
  legs: LegDto[];
}

export class JourneysDto {
  /** The best first, then by arrival. Empty when there's no way to get there. */
  journeys: JourneyDto[];
  /** Pass as `page` for later departures. */
  next_page?: string;
  /**
   * True when the timetable doesn't cover the day asked for and the times
   * come from the same weekday in the timetable's nearest week.
   */
  timetable_estimated: boolean;
}
