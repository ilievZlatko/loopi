import type { Journeys, Place } from '@loopi/api-client';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { publicApi } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { OFFLINE_MAX_AGE } from '@/core/api/offline-cache';

import type { Stop } from './stops';
import { endpointPoint, useRiderPosition, useTrip } from './trip-store';
import { apiLocale } from '@/core/locale';

type Locale = 'en' | 'bg';
const localeOf = (language: string): Locale => apiLocale(language);

/** `value`, once it has stopped changing for `ms`. */
export function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** Address suggestions as the rider types (screen 7). Needs 2 characters. */
export function usePlaceSearch(text: string) {
  const { i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const q = useDebounced(text.trim(), 300);
  const position = useRiderPosition((s) => s.position);
  // About 1 km is enough to rank nearby places first.
  const near = position
    ? { lat: Math.round(position[1] * 100) / 100, lon: Math.round(position[0] * 100) / 100 }
    : undefined;
  return useQuery({
    queryKey: ['places', locale, q, near?.lat, near?.lon],
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Place[]> => {
      const res = await guardApi(() =>
        publicApi.GET('/v1/places/search', { params: { query: { q, locale, ...near } } }),
      );
      return res.places;
    },
  });
}

/**
 * Journeys from A to B (screen 9), with "Later departures" as the next page.
 * Disabled until both points are known.
 */
export function useJourneys() {
  const { i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const { from, to, when } = useTrip();
  const position = useRiderPosition((s) => s.position);
  const a = endpointPoint(from, position);
  const b = endpointPoint(to, position);
  // Rounded so small GPS moves don't plan again; about 10 m.
  const round = (p?: { lat: number; lon: number }) =>
    p && { lat: Math.round(p.lat * 1e4) / 1e4, lon: Math.round(p.lon * 1e4) / 1e4 };
  const fromPoint = round(a);
  const toPoint = round(b);
  const time = when.mode === 'now' ? undefined : when.at.toISOString();
  const timeMode = when.mode === 'arrive' ? 'arrive' : 'depart';

  return useInfiniteQuery({
    queryKey: ['journeys', locale, fromPoint, toPoint, time, timeMode],
    enabled: fromPoint !== undefined && toPoint !== undefined,
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last: Journeys) => last.next_page,
    staleTime: 60_000,
    queryFn: ({ pageParam }) =>
      guardApi(() =>
        publicApi.POST('/v1/journeys/plan', {
          body: {
            from: fromPoint!,
            to: toPoint!,
            time,
            time_mode: timeMode,
            locale,
            page: pageParam,
          },
        }),
      ),
  });
}

/** A point rounded to about 10 m, so small nudges of the map don't look it up again. */
export function roundPoint(point: { lat: number; lon: number }): { lat: number; lon: number } {
  return { lat: Math.round(point.lat * 1e4) / 1e4, lon: Math.round(point.lon * 1e4) / 1e4 };
}

/**
 * The place under the pin in "Choose on map" (screen 8). Disabled while the
 * map is moving (no point yet).
 */
export function useReversePlace(point: { lat: number; lon: number } | undefined) {
  const { i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  const at = point && roundPoint(point);
  return useQuery({
    queryKey: ['place-at', locale, at?.lat, at?.lon],
    enabled: at !== undefined,
    staleTime: 60 * 60_000,
    retry: false,
    queryFn: async (): Promise<Place> =>
      guardApi(() =>
        publicApi.GET('/v1/places/reverse', {
          params: { query: { lat: at!.lat, lon: at!.lon, locale } },
        }),
      ),
  });
}

/**
 * Every stop, for the map. The list changes only with a new timetable, so
 * it is kept for the session and asked for again after six hours.
 */
export function useStops() {
  const { i18n } = useTranslation();
  const locale = localeOf(i18n.language);
  return useQuery({
    queryKey: ['stops', locale],
    staleTime: 6 * 60 * 60_000,
    gcTime: OFFLINE_MAX_AGE,
    queryFn: async (): Promise<Stop[]> => {
      const res = await guardApi(() =>
        publicApi.GET('/v1/stops', { params: { query: { locale } } }),
      );
      return res.stops;
    },
  });
}
