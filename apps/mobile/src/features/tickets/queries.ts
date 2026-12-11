import type { CreatedOrder, CreateOrder, Product, Ticket } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, publicApi, useSession } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';

/** The ticket types and prices. Prices change rarely; an hour is fresh enough. */
export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    staleTime: 60 * 60_000,
    queryFn: async (): Promise<Product[]> =>
      (await guardApi(() => publicApi.GET('/v1/products'))).products,
  });
}

/** The signed-in rider's tickets. Guests have none. */
export function useMyTickets() {
  const signedIn = useSession().status === 'signedIn';
  return useQuery({
    queryKey: ['tickets'],
    enabled: signedIn,
    queryFn: async (): Promise<Ticket[]> => (await guardApi(() => api.GET('/v1/tickets'))).tickets,
  });
}

/**
 * Buys tickets. The caller keeps `key` for one purchase, so a retry after a
 * lost connection can't pay twice.
 */
export function useBuy() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ order, key }: { order: CreateOrder; key: string }): Promise<CreatedOrder> =>
      guardApi(() =>
        api.POST('/v1/orders', { body: order, params: { header: { 'Idempotency-Key': key } } }),
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['tickets'] });
      void client.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

/** Starts a ticket and every other ticket the rider holds from the same purchase. */
export function useActivate() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      ticketId,
      forCompanion = false,
    }: {
      ticketId: string;
      /** For someone riding with the rider: the only way to start one while theirs runs. */
      forCompanion?: boolean;
    }): Promise<Ticket[]> =>
      (
        await guardApi(() =>
          api.POST('/v1/tickets/activate', {
            body: { ticket_id: ticketId, for_companion: forCompanion },
          }),
        )
      ).tickets,
    // Refused too: the list may be stale, e.g. a ticket started on another phone.
    onSettled: () => void client.invalidateQueries({ queryKey: ['tickets'] }),
  });
}
