import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { publicApi } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { OFFLINE_MAX_AGE } from '@/core/api/offline-cache';

import type { LineDetail, LineSummary, ScheduledVehicle, StopDepartures } from './timetable';
import { apiLocale } from '@/core/locale';

type Locale = 'en' | 'bg';
const useLocale = (): Locale => apiLocale(useTranslation().i18n.language);

/** Every line (screen 13). They change only with a new timetable. */
export function useLines() {
  const locale = useLocale();
  return useQuery({
    queryKey: ['lines', locale],
    staleTime: 6 * 60 * 60_000,
    gcTime: OFFLINE_MAX_AGE,
    queryFn: async (): Promise<LineSummary[]> => {
      const res = await guardApi(() =>
        publicApi.GET('/v1/lines', { params: { query: { locale } } }),
      );
      return res.lines;
    },
  });
}

/** How often the line map asks where the buses are. */
export const VEHICLES_REFRESH_MS = 15_000;

/**
 * Where a line's buses should be now by the timetable, one way (screen 14),
 * asked again every few seconds while the line is on the map. Waits while
 * `id` is undefined.
 */
export function useLineVehicles(id: string | undefined, direction: number | undefined) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['line-vehicles', id, direction, locale],
    enabled: id !== undefined,
    refetchInterval: VEHICLES_REFRESH_MS,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<ScheduledVehicle[]> => {
      const res = await guardApi(() =>
        publicApi.GET('/v1/lines/{id}/vehicles', {
          params: {
            path: { id: id! },
            query: { locale, direction: direction === 1 ? 1 : 0 },
          },
        }),
      );
      return res.vehicles;
    },
  });
}

/** A line's directions and stops on a day (screen 14). Waits while `id` is undefined. */
export function useLine(id: string | undefined, date: string) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['line', id, date, locale],
    enabled: id !== undefined,
    staleTime: 30 * 60_000,
    gcTime: OFFLINE_MAX_AGE,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<LineDetail> =>
      guardApi(() =>
        publicApi.GET('/v1/lines/{id}', {
          params: { path: { id: id! }, query: { date, locale } },
        }),
      ),
  });
}

/**
 * A stop's departures on a day (screens 14, 14b and 15), all lines or one
 * line's one direction.
 */
export function useStopDepartures(
  stopId: string | undefined,
  date: string,
  only?: { line: string; direction: number },
) {
  const locale = useLocale();
  return useQuery({
    queryKey: ['stop-departures', stopId, date, only?.line, only?.direction, locale],
    enabled: stopId !== undefined,
    staleTime: 30 * 60_000,
    gcTime: OFFLINE_MAX_AGE,
    placeholderData: keepPreviousData,
    queryFn: (): Promise<StopDepartures> =>
      guardApi(() =>
        publicApi.GET('/v1/stops/{id}/departures', {
          params: {
            path: { id: stopId! },
            query: {
              date,
              locale,
              line: only?.line,
              direction: only?.direction as 0 | 1 | undefined,
            },
          },
        }),
      ),
  });
}
