import type { Journey, Product, Ticket } from '@loopi/api-client';

import { useProducts, useMyTickets } from './queries';
import { bestProduct, coveringTickets, rideWindowMinutes } from './tickets';

/** What a journey needs: nothing (a walk), a ticket held already, or one to buy. */
export type RideTicket =
  { kind: 'none' } | { kind: 'covered'; ticket: Ticket } | { kind: 'buy'; product: Product };

/** The ticket answer for one journey and one rider, from what's loaded. */
export function rideTicket(
  journey: Journey,
  products: Product[] | undefined,
  held: Ticket[] | undefined,
  now: Date,
): RideTicket {
  const window = rideWindowMinutes(journey);
  if (window === undefined) return { kind: 'none' };
  const covering = coveringTickets(held ?? [], journey, now)[0];
  if (covering) return { kind: 'covered', ticket: covering };
  const product = products && bestProduct(products, window, 1);
  return product ? { kind: 'buy', product } : { kind: 'none' };
}

/** `rideTicket` for any journey, with the products and the rider's tickets. */
export function useRideTicket(): (journey: Journey, now: Date) => RideTicket {
  const products = useProducts().data;
  const held = useMyTickets().data;
  return (journey, now) => rideTicket(journey, products, held, now);
}
