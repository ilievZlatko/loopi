import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Easing, View } from 'react-native';

import { useReduceMotion } from '@/core/preferences';

/** One shimmer: from dim to a little brighter and back. */
const PULSE_MS = 900;
const DIM = 0.45;
const BRIGHT = 0.75;

/**
 * Card-shaped blocks where a list is loading (scope 7.3, "Skeleton
 * shimmer"). They pulse gently on the native driver (opacity only, off
 * the JS thread); with reduce motion on they stay still.
 */
export function Skeleton({
  rows,
  height = 64,
  label,
}: {
  rows: number;
  height?: number;
  /** Read out instead of the blocks; "Loading" by default. */
  label?: string;
}) {
  const { t } = useTranslation();
  const calm = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(DIM));
  useEffect(() => {
    if (calm) {
      opacity.setValue(DIM);
      return;
    }
    const ease = Easing.bezier(0.77, 0, 0.175, 1);
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: BRIGHT,
          duration: PULSE_MS,
          easing: ease,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: DIM,
          duration: PULSE_MS,
          easing: ease,
          useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [calm, opacity]);
  return (
    <View
      style={{ gap: 10 }}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? t('common.loading')}
    >
      {Array.from({ length: rows }, (_, i) => (
        <Animated.View key={i} className="rounded-card bg-surface" style={{ height, opacity }} />
      ))}
    </View>
  );
}
