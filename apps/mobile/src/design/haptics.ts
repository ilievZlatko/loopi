import * as Haptics from 'expo-haptics';

/**
 * The app's haptics, one per meaningful moment and never the only feedback:
 * many riders have them off, and most Android phones barely buzz. Failures
 * are ignored, since a missing buzz must never break a tap.
 */
/** Fires a haptic and forgets it; a failure, or no haptics at all, is fine. */
function quietly(buzz: () => Promise<void> | undefined): void {
  try {
    void Promise.resolve(buzz()).catch(() => undefined);
  } catch {
    // No haptics engine: nothing to feel.
  }
}

export const haptic = {
  /** A value ticks to another: a tab, a chip, a star. */
  selection: () => quietly(() => Haptics.selectionAsync()),
  /** A button press, a sheet catching its place. */
  light: () => quietly(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Something finished well: a purchase, an activation. */
  success: () => quietly(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Something failed. */
  error: () => quietly(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
