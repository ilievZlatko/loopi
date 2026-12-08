import { timeLeftParts } from '@/features/tickets/tickets';

/** How a running ticket stands at `now`: the share left and the time left. */
export function ticketTiming(validFrom: number, validUntil: number, now: number) {
  const total = Math.max(1, validUntil - validFrom);
  const leftMs = Math.max(0, validUntil - now);
  const minutes = Math.ceil(leftMs / 60_000);
  return {
    progress: leftMs / total,
    left: timeLeftParts(minutes),
  };
}
