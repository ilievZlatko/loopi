import { IsEnum } from 'class-validator';

import { CityId } from '../cities/cities';
import { AlertEffect } from '../live/live-feed';
import { LineSummaryDto, LocaleQueryDto } from './lines.dto';
import { StopDto } from './stops.dto';

export class ListAlertsQueryDto extends LocaleQueryDto {
  /** The city, from `GET /cities`. */
  @IsEnum(CityId)
  city: CityId;
}

export class AlertDto {
  /** Stays the same while the notice does. */
  id: string;
  /** What it means for riders. */
  effect: AlertEffect;
  /** The city's own words, as plain text with line breaks. */
  text: string;
  /** The text's language: the rider's own, or the nearest the city writes in. @example en */
  language: string;
  /** The lines it's about, in number order. */
  lines: LineSummaryDto[];
  /** The stops it's about. */
  stops: StopDto[];
  /** Null when the city doesn't say. It can be ahead. */
  starts_at: Date | null;
  /** Null when the city doesn't say. */
  ends_at: Date | null;
  /** The city's page about it. */
  url: string | null;
}

export class AlertsDto {
  city: CityId;
  /** False when the city shares no notices, or they can't be read now: don't say that all is as planned. */
  available: boolean;
  /** Those that apply now first, then the coming ones. */
  alerts: AlertDto[];
}
