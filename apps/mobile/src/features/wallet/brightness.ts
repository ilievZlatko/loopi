import { requireOptionalNativeModule } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Platform } from 'react-native';

/** The parts of expo-brightness's native module the ticket screen uses. */
interface BrightnessModule {
  getBrightnessAsync(): Promise<number>;
  setBrightnessAsync(value: number): Promise<void>;
  restoreSystemBrightnessAsync?(): Promise<void>;
}

// Reached directly rather than through `expo-brightness`, whose import throws
// in a build made before the package was added; there this is null.
const native = requireOptionalNativeModule<BrightnessModule>('ExpoBrightness');

/**
 * Turns the screen up to full while the calling screen is in front, so a
 * reader can scan the QR code, and puts it back on leaving. Needs no
 * permission. Without the native module the screen keeps its brightness.
 */
export function useBrightScreen() {
  useFocusEffect(
    useCallback(() => {
      if (!native) return;
      const module = native;
      let before: number | undefined;
      let left = false;
      void (async () => {
        try {
          before = await module.getBrightnessAsync();
          if (!left) await module.setBrightnessAsync(1);
        } catch {
          // Leave the brightness as it is.
        }
      })();
      return () => {
        left = true;
        const restore =
          Platform.OS === 'android' && module.restoreSystemBrightnessAsync
            ? module.restoreSystemBrightnessAsync()
            : before !== undefined
              ? module.setBrightnessAsync(before)
              : Promise.resolve();
        void restore.catch(() => undefined);
      };
    }, []),
  );
}
