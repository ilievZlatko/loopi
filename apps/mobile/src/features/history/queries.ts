import type { Order, PaymentMethod, PaymentMethodOption } from '@loopi/api-client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api, useSession } from '@/core/api/api';
import { guardApi } from '@/core/api/errors';

/** The rider's paid purchases, newest first. Guests have none. */
export function useOrders() {
  const signedIn = useSession().status === 'signedIn';
  return useQuery({
    queryKey: ['orders'],
    enabled: signedIn,
    queryFn: async (): Promise<Order[]> => (await guardApi(() => api.GET('/v1/orders'))).orders,
  });
}

/** Emails the receipt for one purchase to the account's address. */
export function useEmailReceipt() {
  return useMutation({
    mutationFn: async (orderId: string): Promise<void> => {
      await guardApi(() =>
        api.POST('/v1/orders/{id}/receipt', { params: { path: { id: orderId } } }),
      );
    },
  });
}

/** The ways the rider can pay, with the default marked. Only test cards until launch. */
export function usePaymentMethods() {
  const signedIn = useSession().status === 'signedIn';
  return useQuery({
    queryKey: ['payment-methods'],
    enabled: signedIn,
    queryFn: async (): Promise<PaymentMethodOption[]> =>
      (await guardApi(() => api.GET('/v1/payment-methods'))).methods,
  });
}

/** Makes a method the one checkout picks first. */
export function useSetDefaultMethod() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (method: PaymentMethod): Promise<PaymentMethodOption[]> =>
      (await guardApi(() => api.PUT('/v1/payment-methods/default', { body: { method } }))).methods,
    onSuccess: (methods) => client.setQueryData(['payment-methods'], methods),
  });
}
