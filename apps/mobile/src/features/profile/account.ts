import type { User } from '@loopi/api-client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api, session } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';
import { apiLocale } from '@/core/locale';

/** A name as the rider typed it: trimmed, and null when left empty. */
export function cleanName(text: string): string | null {
  const name = text.trim().replace(/\s+/g, ' ');
  return name === '' ? null : name.slice(0, 100);
}

/** Changes the rider's name and keeps the new user on the phone. */
export function useUpdateName() {
  return useMutation({
    mutationFn: async (name: string | null): Promise<User> => {
      const user = await guardApi(() => api.PATCH('/v1/me', { body: { display_name: name } }));
      await session.setUser(user);
      return user;
    },
  });
}

/**
 * Tells the API which language to use for emails and place names. Best
 * effort: the app's own language changes either way.
 */
export async function syncLanguage(language: string): Promise<void> {
  const user = session.store.getState().user;
  const locale = apiLocale(language);
  if (!user || user.locale === locale) return;
  try {
    await session.setUser(await guardApi(() => api.PATCH('/v1/me', { body: { locale } })));
  } catch {
    // Offline or signed out: the next change tries again.
  }
}

/** Deletes the account, then forgets it on this phone. */
export function useDeleteAccount() {
  const queries = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await guardApi(() => api.DELETE('/v1/me'));
      await session.forget();
      queries.clear();
    },
  });
}
