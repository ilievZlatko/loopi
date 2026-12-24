import { Injectable } from '@nestjs/common';

import type { CityId } from '../cities/cities';
import { Clock } from '../common/clock';
import type { LiveAlert } from '../live/live-feed';
import { LiveService } from '../live/live.service';
import { Locale } from '../users/user.dto';
import type { AlertDto, AlertsDto } from './alerts.dto';
import { type Catalogue, CatalogueService } from './catalogue.service';
import { toLineSummary, toStop } from './transit-dtos';

/** Which languages a rider reads best, after their own. */
const NEXT_BEST: Record<Locale, string[]> = {
  [Locale.Bg]: ['bg', 'en'],
  [Locale.En]: ['en', 'bg'],
  [Locale.Uk]: ['uk', 'en', 'bg'],
  [Locale.De]: ['de', 'en', 'bg'],
};

/** The cities' notices about their lines and stops. */
@Injectable()
export class AlertsService {
  constructor(
    private readonly catalogue: CatalogueService,
    private readonly live: LiveService,
    private readonly clock: Clock,
  ) {}

  async list(city: CityId, locale: Locale = Locale.Bg): Promise<AlertsDto> {
    const found = this.live.alerts(city);
    if (!found?.length) return { city, available: found !== undefined, alerts: [] };
    const catalogue = await this.catalogue.of(city);
    const alerts = found.map((alert) => this.toDto(alert, catalogue, locale));
    const now = this.clock.now();
    const starts = (a: AlertDto) => (a.starts_at && a.starts_at > now ? a.starts_at.getTime() : 0);
    return { city, available: true, alerts: alerts.sort((a, b) => starts(a) - starts(b)) };
  }

  private toDto(alert: LiveAlert, catalogue: Catalogue, locale: Locale): AlertDto {
    const now = this.clock.now();
    // The one it's in, or the next.
    const period = alert.periods
      .filter((p) => !p.end || p.end > now)
      .sort((a, b) => (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0))[0];
    const language =
      NEXT_BEST[locale].find((l) => alert.texts.has(l)) ?? [...alert.texts.keys()][0]!;
    const about = new Set(alert.lineIds);
    return {
      id: alert.id,
      effect: alert.effect,
      text: alert.texts.get(language)!,
      language,
      lines: catalogue.lines
        .filter(({ line }) => about.has(line.id))
        .map((entry) => toLineSummary(entry, this.live.lineLevel(entry.line.id), locale)),
      stops: alert.stopIds
        .map((id) => catalogue.stops.get(id))
        .filter((stop) => stop !== undefined)
        .map((stop) => toStop(stop, locale)),
      starts_at: period?.start ?? null,
      ends_at: period?.end ?? null,
      url: alert.links.get(language) ?? null,
    };
  }
}
