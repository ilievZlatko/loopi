import { useWindowDimensions } from 'react-native';

/**
 * The iPhone Duo's inner screen, open and held landscape (scope, section 7.2):
 * the list or content column on the left half, the map or details on the
 * right half, the tab rail low on the right edge under the thumb, and nothing
 * to tap on the fold.
 * Closed, the Duo keeps the rail in the same place, so the tabs don't move as
 * it folds: one column, stopping short of the rail. Phones held upright keep
 * the floating tab bar at the bottom.
 */

/** Wider than this, and wider than tall, the screen splits in two. */
export const SPLIT_MIN_WIDTH = 700;
/**
 * Screens at least this wide for their height have the tab rail: the Duo,
 * closed (466 × 678) or open, and tablets. Upright phones are near 0.46.
 */
export const RAIL_MIN_ASPECT = 0.6;

/** The rail: 54 tabs with 7 round them, 16 from the right edge, a little up from the bottom. */
export const RAIL_WIDTH = 68;
export const RAIL_EDGE = 16;
export const RAIL_BOTTOM = 56;
/** What the screen's right side keeps clear for the rail: its width, its margin and a gap. */
export const RAIL_CLEAR = RAIL_EDGE + RAIL_WIDTH + 12;

/** Where the left column starts. */
export const COLUMN_LEFT = 16;
/** Space kept clear on each side of the fold. */
const FOLD_CLEAR_LEFT = 9;
const FOLD_CLEAR_RIGHT = 14;
/** The right panel's margin from the screen's edges. */
export const PANEL_MARGIN = 12;

type Common = {
  width: number;
  height: number;
  /** The tabs are in the rail on the right edge, not the bar at the bottom. */
  rail: boolean;
  /** The column the tabs' content keeps to: where it starts and how wide it is. */
  column: { left: number; width: number };
};

export type Panes =
  | (Common & { split: false })
  | (Common & {
      split: true;
      /** The fold's x. */
      fold: number;
      /** The right half's panel, inset from the fold, the edges and the rail. */
      panel: { left: number; width: number };
    });

export function panesFor(width: number, height: number): Panes {
  if (width < SPLIT_MIN_WIDTH || width <= height) {
    const rail = width / height >= RAIL_MIN_ASPECT;
    const right = rail ? RAIL_CLEAR : COLUMN_LEFT;
    return {
      split: false,
      width,
      height,
      rail,
      column: { left: COLUMN_LEFT, width: width - COLUMN_LEFT - right },
    };
  }
  const fold = Math.floor(width / 2);
  const columnRight = fold - FOLD_CLEAR_LEFT;
  const panelLeft = fold + FOLD_CLEAR_RIGHT;
  return {
    split: true,
    width,
    height,
    rail: true,
    fold,
    column: { left: COLUMN_LEFT, width: columnRight - COLUMN_LEFT },
    panel: { left: panelLeft, width: width - panelLeft - RAIL_CLEAR },
  };
}

/** The current screen's panes; follows the Duo as it opens and closes. */
export function usePanes(): Panes {
  const { width, height } = useWindowDimensions();
  return panesFor(width, height);
}
