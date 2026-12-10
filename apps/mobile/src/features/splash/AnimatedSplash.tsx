import { useEffect } from 'react';
import { useReduceMotion } from '@/core/preferences';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { BrandBackground } from '@/design/components/BrandBackground';
import { BusLogo, Wordmark } from '@/design/components/BusLogo';

/**
 * Screen 1: the bus bounces in, then the wordmark fades up (up to 1.2 s).
 * With reduce motion on, both simply appear. Calls `onDone` when finished.
 */
export function AnimatedSplash({
  onDone,
  onLayout,
}: {
  onDone: () => void;
  onLayout?: () => void;
}) {
  const reduceMotion = useReduceMotion();
  const bus = useSharedValue(reduceMotion ? 1 : 0);
  const word = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (reduceMotion) {
      const timer = setTimeout(onDone, 500);
      return () => clearTimeout(timer);
    }
    bus.value = withSpring(1, { damping: 9, stiffness: 140, mass: 0.8 });
    word.value = withDelay(
      450,
      withSequence(
        withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 350 }, (finished) => {
          if (finished) runOnJS(onDone)();
        }),
      ),
    );
    return undefined;
  }, [bus, word, onDone, reduceMotion]);

  const busStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, bus.value * 2),
    transform: [{ translateY: (1 - bus.value) * -60 }, { scale: 0.8 + bus.value * 0.2 }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: [{ translateY: (1 - word.value) * 16 }],
  }));

  return (
    <Animated.View
      exiting={FadeOut.duration(250)}
      onLayout={onLayout}
      style={StyleSheet.absoluteFill}
      accessibilityLabel="Loopi"
    >
      <BrandBackground>
        <View className="flex-1 items-center justify-center">
          <Animated.View style={busStyle}>
            <BusLogo size={150} />
          </Animated.View>
          <Animated.View style={[wordStyle, { marginTop: 8 }]}>
            <Wordmark fontSize={64} />
          </Animated.View>
        </View>
      </BrandBackground>
    </Animated.View>
  );
}
