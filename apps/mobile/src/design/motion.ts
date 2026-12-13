import { Easing } from 'react-native-reanimated';

/**
 * Motion tokens (scope 7.3). Motion explains change; with reduce motion on,
 * animations become a short fade (`duration.calm`) or nothing.
 */
export const duration = {
  /** Tap feedback: a small scale. */
  press: 120,
  /** Small state changes: a chip, a toggle, the tab bar's slide. */
  quick: 200,
  /** The fade that replaces movement when reduce motion is on. */
  calm: 200,
  /** Sheets and cards coming in. */
  sheet: 300,
  /** One-off moments such as the purchase success badge. */
  emphasis: 420,
  /** The map moving to a place or route. */
  map: 500,
} as const;

/** Never ease-in on UI: it delays the moment the rider is watching. */
export const easing = {
  /** Things entering or leaving, and the default. */
  out: Easing.bezier(0.23, 1, 0.32, 1),
  /** Things moving from one place on screen to another. */
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
  /** Sheets, the iOS sheet curve. */
  sheet: Easing.bezier(0.32, 0.72, 0, 1),
} as const;

/** Springs for what a finger moves; pass the gesture's velocity on release. */
export const spring = {
  /** Settles without overshoot. */
  settle: { duration: 400, dampingRatio: 1 },
  /** Snaps back after a drag, a little give. */
  snap: { duration: 400, dampingRatio: 0.8 },
  /** Sheets and drawers. */
  sheet: { duration: 300, dampingRatio: 0.8 },
} as const;
