import { CheckIcon } from 'phosphor-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/core/preferences';
import { duration, easing } from '@/design/motion';
import { useTheme } from '@/design/theme';

import { confettiDots } from './success-burst';

const BADGE = 80;
const DOTS = confettiDots(8, 64);

/**
 * The success badge (screen 19): a chartreuse check that settles in, with a
 * short burst of confetti dots that stay round it. Plays once, on mount,
 * well inside the 1.2 s the motion table allows. With reduce motion it only
 * fades in: no scale, no movement.
 */
export function SuccessBurst() {
  const { colors } = useTheme();
  const calm = useReduceMotion();
  const badge = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    badge.set(
      withTiming(1, { duration: calm ? duration.calm : duration.emphasis, easing: easing.out }),
    );
    burst.set(
      withDelay(
        calm ? 0 : 140,
        withTiming(1, { duration: calm ? duration.calm : 620, easing: easing.out }),
      ),
    );
  }, [badge, burst, calm]);

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.get(),
    transform: [{ scale: calm ? 1 : 0.85 + 0.15 * badge.get() }],
  }));
  const checkStyle = useAnimatedStyle(() => ({
    opacity: badge.get(),
    transform: [{ scale: calm ? 1 : 0.6 + 0.4 * badge.get() }],
  }));
  const tones = [colors.primary, colors.accent, colors.coral];

  return (
    <View className="items-center justify-center" style={{ width: BADGE, height: BADGE }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={{ position: 'absolute', left: '50%', top: '50%' }}
      >
        {DOTS.map((dot, i) => (
          <Dot
            key={i}
            progress={burst}
            calm={calm}
            x={dot.x}
            y={dot.y}
            size={dot.size}
            color={tones[dot.tone]!}
          />
        ))}
      </View>
      <Animated.View
        className="items-center justify-center rounded-full bg-accent"
        style={[{ width: BADGE, height: BADGE }, badgeStyle]}
      >
        <Animated.View style={checkStyle}>
          <CheckIcon size={40} weight="bold" color={colors.ink} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Dot({
  progress,
  calm,
  x,
  y,
  size,
  color,
}: {
  progress: SharedValue<number>;
  calm: boolean;
  x: number;
  y: number;
  size: number;
  color: string;
}) {
  // From the badge's edge out to its resting place; calm, it just fades in there.
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const travel = calm ? 1 : 0.35 + 0.65 * p;
    return {
      opacity: p,
      transform: [{ translateX: x * travel - size / 2 }, { translateY: y * travel - size / 2 }],
    };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}
