/**
 * The tab bar's geometry. Tabs are `tab` wide and `gap` apart; the selected
 * one widens to `pill`. While the selection slides between two tabs, one
 * narrows as the other widens, so the bar keeps its width.
 */
export type TabSizes = { tab: number; pill: number; gap: number };

/** Width of the tab at `index` while the selection sits at `position` (a tab index, or between two). */
export function tabWidth(index: number, position: number, sizes: TabSizes): number {
  'worklet';
  return sizes.tab + (sizes.pill - sizes.tab) * Math.max(0, 1 - Math.abs(index - position));
}

/** Left edge of the tab at `index`. */
export function tabLeft(index: number, position: number, sizes: TabSizes): number {
  'worklet';
  let x = 0;
  for (let i = 0; i < index; i++) x += tabWidth(i, position, sizes) + sizes.gap;
  return x;
}

/** The selection pill's left edge and width: between the two tabs either side of `position`. */
export function pillFrame(
  position: number,
  count: number,
  sizes: TabSizes,
): { x: number; width: number } {
  'worklet';
  const from = Math.max(0, Math.min(count - 1, Math.floor(position)));
  const to = Math.min(count - 1, from + 1);
  const t = position - from;
  const ax = tabLeft(from, position, sizes);
  const bx = tabLeft(to, position, sizes);
  const aw = tabWidth(from, position, sizes);
  const bw = tabWidth(to, position, sizes);
  return { x: ax + (bx - ax) * t, width: aw + (bw - aw) * t };
}
