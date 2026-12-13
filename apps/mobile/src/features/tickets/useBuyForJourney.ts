import type { Journey, Product } from '@loopi/api-client';
import { askToSignIn } from '@/features/auth/sign-in-prompt';
import { router } from 'expo-router';

import { useSession } from '@/core/api/api';
import { useTrip } from '@/features/plan/trip-store';

import { startsNow } from './tickets';

/**
 * Buys tickets for a route and starts its trip once paid: from route
 * details and straight from a route option. A guest is asked to sign in.
 * A ticket for a ride that leaves within its window is activated on buying.
 */
export function useBuyForJourney(): (
  journey: Journey,
  toLabel: string,
  product: Product,
  riders: number,
  now: Date,
) => void {
  const setBuyingFor = useTrip((s) => s.setBuyingFor);
  const { status } = useSession();
  return (journey, toLabel, product, riders, now) => {
    if (status !== 'signedIn') {
      askToSignIn('buy');
      return;
    }
    setBuyingFor({ journey, toLabel });
    router.push({
      pathname: '/checkout',
      params: {
        product: product.code,
        riders: String(riders),
        trip: '1',
        ...(startsNow(journey, now.getTime()) ? { activate: '1' } : {}),
      },
    });
  };
}
