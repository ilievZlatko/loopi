import type { components } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, useSession } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { secureStorage } from '@/core/session/storage';

export type Favourites = components['schemas']['FavouritesDto'];
export type FavouriteKind = 'lines' | 'stops';

export const NO_FAVOURITES: Favourites = { lines: [], stops: [] };

/** Per rider, so another account on this phone never sees them. */
const keyFor = (userId: string) => `loopi.favourites.${userId}`;
export const favouritesKey = ['me', 'favourites'] as const;

/** A kept copy, or nothing when it is missing or not ours. */
export function parseFavourites(raw: string | null): Favourites | undefined {
  if (!raw) return undefined;
  try {
    const value = JSON.parse(raw) as Partial<Favourites>;
    const ids = (list: unknown) =>
      Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
    return { lines: ids(value.lines), stops: ids(value.stops) };
  } catch {
    return undefined;
  }
}

/** The favourites with one starred or unstarred, keeping the order: new ones last. */
export function toggled(
  favourites: Favourites,
  kind: FavouriteKind,
  id: string,
  on: boolean,
): Favourites {
  const without = favourites[kind].filter((x) => x !== id);
  return { ...favourites, [kind]: on ? [...without, id] : without };
}

/**
 * The items of a list that are favourites, in the order they were starred.
 * Ids no longer in the list (a line that left the timetable) are skipped.
 */
export function pickFavourites<T extends { id: string }>(
  items: readonly T[],
  ids: readonly string[],
) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/**
 * The rider's favourite lines and stops; none for guests. The last list
 * stays on the phone, so Favourites still shows offline.
 */
export function useFavourites() {
  const { status, user } = useSession();
  const signedIn = status === 'signedIn' && !!user;
  const query = useQuery({
    queryKey: [...favouritesKey, user?.id],
    enabled: signedIn,
    queryFn: async (): Promise<Favourites> => {
      try {
        const favourites = await guardApi(() => api.GET('/v1/me/favourites'));
        void secureStorage.set(keyFor(user!.id), JSON.stringify(favourites)).catch(() => undefined);
        return favourites;
      } catch (error) {
        const kept = parseFavourites(await secureStorage.get(keyFor(user!.id)).catch(() => null));
        if (kept) return kept;
        throw error;
      }
    },
  });
  return { ...query, signedIn, favourites: query.data ?? NO_FAVOURITES };
}

/**
 * Stars or unstars a line or stop. The star changes at once; if the server
 * says no, it goes back.
 */
export function useToggleFavourite() {
  const queries = useQueryClient();
  const { user } = useSession();
  const key = [...favouritesKey, user?.id];
  return useMutation({
    mutationFn: ({ kind, id, on }: { kind: FavouriteKind; id: string; on: boolean }) => {
      const params = { params: { path: { id } } };
      if (kind === 'lines') {
        return guardApi(() =>
          on
            ? api.PUT('/v1/me/favourites/lines/{id}', params)
            : api.DELETE('/v1/me/favourites/lines/{id}', params),
        );
      }
      return guardApi(() =>
        on
          ? api.PUT('/v1/me/favourites/stops/{id}', params)
          : api.DELETE('/v1/me/favourites/stops/{id}', params),
      );
    },
    onMutate: async ({ kind, id, on }) => {
      await queries.cancelQueries({ queryKey: key });
      const before = queries.getQueryData<Favourites>(key);
      queries.setQueryData<Favourites>(key, toggled(before ?? NO_FAVOURITES, kind, id, on));
      return { before };
    },
    onError: (_error, _vars, context) => {
      if (context) queries.setQueryData(key, context.before);
    },
    onSuccess: (favourites) => {
      queries.setQueryData(key, favourites);
      if (user) {
        void secureStorage.set(keyFor(user.id), JSON.stringify(favourites)).catch(() => undefined);
      }
    },
  });
}
