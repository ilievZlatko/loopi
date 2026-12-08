/** How much wider the selected tab is than the others. */
export const SELECTED_GROW = 1.3;

/**
 * The share of the bar each tab takes while the selection sits at `position`
 * (a tab index, or between two while it slides): the selected tab grows by
 * SELECTED_GROW, shared between the two tabs either side of a half-way slide.
 */
export function tabWeight(index: number, position: number): number {
  'worklet';
  return 1 + (SELECTED_GROW - 1) * Math.max(0, 1 - Math.abs(index - position));
}

/** Left edge and width of the tab at `index`, in a row `width` wide with `gap` between tabs. */
export function tabFrame(
  index: number,
  position: number,
  count: number,
  width: number,
  gap: number,
): { x: number; width: number } {
  'worklet';
  let total = 0;
  for (let i = 0; i < count; i++) total += tabWeight(i, position);
  const unit = (width - gap * (count - 1)) / total;
  let x = 0;
  for (let i = 0; i < index; i++) x += tabWeight(i, position) * unit + gap;
  return { x, width: tabWeight(index, position) * unit };
}

/**
 * The selection pill's left edge and width while it slides: between the
 * frames of the two tabs either side of `position`.
 */
export function pillFrame(
  position: number,
  count: number,
  width: number,
  gap: number,
): { x: number; width: number } {
  'worklet';
  const from = Math.max(0, Math.min(count - 1, Math.floor(position)));
  const to = Math.min(count - 1, from + 1);
  const t = position - from;
  const a = tabFrame(from, position, count, width, gap);
  const b = tabFrame(to, position, count, width, gap);
  return { x: a.x + (b.x - a.x) * t, width: a.width + (b.width - a.width) * t };
}
