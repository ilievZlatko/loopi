/**
 * The tab bar's geometry: the tabs share the bar's width equally, and the
 * selection pill sits over the selected one, or between two while it slides.
 */

/** The width of the floating bars (tab bar and ticket pill): the screen less 16 a side, at most 440. */
export const BAR_MAX_WIDTH = 440;
export const BAR_SIDE_MARGIN = 16;

/** The selection pill's left edge and width when the selection is at `position` (a tab index, or between two). */
export function pillFrame(
  position: number,
  count: number,
  width: number,
): { x: number; width: number } {
  'worklet';
  const tab = count > 0 ? width / count : 0;
  const clamped = Math.max(0, Math.min(count - 1, position));
  return { x: clamped * tab, width: tab };
}
