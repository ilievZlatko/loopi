import type { CreateSavedPlace, SavedPlace } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, useSession } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { secureStorage } from '@/core/session/storage';

import { parseSavedPlaces } from './kinds';

/** Per rider, so another account on this phone never sees them. */
const keyFor = (userId: string) => `loopi.savedPlaces.${userId}`;
export const savedPlacesKey = ['me', 'places'] as const;

/**
 * The rider's saved places; none for guests. The last list stays on the
 * phone, so the shortcuts work offline.
 */
export function useSavedPlaces() {
  const { status, user } = useSession();
  const signedIn = status === 'signedIn' && !!user;
  return useQuery({
    queryKey: [...savedPlacesKey, user?.id],
    enabled: signedIn,
    queryFn: async (): Promise<SavedPlace[]> => {
      try {
        const places = await guardApi(() => api.GET('/v1/me/places'));
        void secureStorage.set(keyFor(user!.id), JSON.stringify(places)).catch(() => undefined);
        return places;
      } catch (error) {
        const kept = parseSavedPlaces(await secureStorage.get(keyFor(user!.id)).catch(() => null));
        if (kept.length > 0) return kept;
        throw error;
      }
    },
  });
}

export function useSavePlace() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: ({ id, place }: { id?: string; place: CreateSavedPlace }) =>
      id
        ? guardApi(() => api.PATCH('/v1/me/places/{id}', { params: { path: { id } }, body: place }))
        : guardApi(() => api.POST('/v1/me/places', { body: place })),
    onSuccess: () => queries.invalidateQueries({ queryKey: savedPlacesKey }),
  });
}

export function useDeletePlace() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      guardApi(() => api.DELETE('/v1/me/places/{id}', { params: { path: { id } } })),
    onSuccess: () => queries.invalidateQueries({ queryKey: savedPlacesKey }),
  });
}
