import { cityOfId } from '../cities/cities';
import type { Locale } from '../users/user.dto';
import type { Catalogue, CatalogueLine } from './catalogue.service';
import { feedName } from './feed-names';
import { lineColors } from './line-colors';
import type { DepartureDto, LineMode, LineSummaryDto } from './lines.dto';
import type { StopDto } from './stops.dto';
import { namedEnds, routeEnds } from './timetable';
import type { PlannerDeparture, PlannerStop } from './trip-planner';

export function toStop(s: PlannerStop, locale: Locale): StopDto {
  return { id: s.id, name: feedName(s, locale), lat: s.lat, lon: s.lon };
}

export function toLineSummary({ line, directions }: CatalogueLine, locale: Locale): LineSummaryDto {
  const named = cityOfId(line.id)?.lineNameHasEnds ? namedEnds(line.longName) : undefined;
  const { from, to } = named ?? routeEnds(directions[0]!.main.stops);
  return {
    id: line.id,
    name: line.name,
    mode: line.mode as LineMode,
    ...lineColors(line.color),
    from: feedName(from, locale),
    to: feedName(to, locale),
  };
}

export interface DepartureFilter {
  /** Only this line's. */
  line?: string;
  /** Only the ones going this way. */
  direction?: 0 | 1;
}

/**
 * A stop's departures in time order, without the trips that end there: riders
 * can't board those. A trip the feed has twice, as Burgas's does, shows once.
 */
export function toDepartures(
  departures: PlannerDeparture[],
  stopId: string,
  catalogue: Catalogue,
  filter: DepartureFilter,
  locale: Locale,
): DepartureDto[] {
  const seen = new Set<string>();
  return departures
    .flatMap((d) => {
      const pattern = catalogue.patterns.get(d.pattern);
      if (!pattern || pattern.last.id === stopId) return [];
      if (filter.line !== undefined && pattern.line.id !== filter.line) return [];
      if (filter.direction !== undefined && pattern.direction !== filter.direction) return [];
      const same = `${pattern.line.id} ${pattern.last.id} ${d.at.getTime()}`;
      if (seen.has(same)) return [];
      seen.add(same);
      return [
        {
          trip_id: d.tripId,
          line_id: pattern.line.id,
          line: pattern.line.name,
          mode: pattern.line.mode as LineMode,
          ...lineColors(pattern.line.color),
          direction: pattern.direction,
          to: feedName(pattern.last, locale),
          time: d.at,
        },
      ];
    })
    .sort((a, b) => a.time.getTime() - b.time.getTime());
}
