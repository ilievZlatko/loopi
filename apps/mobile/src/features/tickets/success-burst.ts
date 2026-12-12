/** Where a confetti dot rests around the success badge, from its centre. */
export interface ConfettiDot {
  x: number;
  y: number;
  size: number;
  /** Which of the burst colours it takes, in turn. */
  tone: number;
}

/**
 * A few dots spaced evenly round the badge, alternating near and far and
 * large and small so the burst doesn't read as a ring. The first sits a
 * little off the top, so no dot lands right above the check.
 */
export function confettiDots(count: number, radius: number): ConfettiDot[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + Math.PI / count + (i * 2 * Math.PI) / count;
    const far = i % 2 === 0;
    const r = radius * (far ? 1 : 0.78);
    return {
      x: Math.round(Math.cos(angle) * r),
      y: Math.round(Math.sin(angle) * r),
      size: far ? 8 : 6,
      tone: i % 3,
    };
  });
}
