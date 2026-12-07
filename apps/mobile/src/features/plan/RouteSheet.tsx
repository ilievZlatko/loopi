import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/design/theme';

/**
 * The bottom sheet for routes (screens 9 and 10): opens at half height and
 * drags up to full height by its handle and header. The body scrolls.
 * With reduce motion it snaps without sliding.
 */
export function RouteSheet({
  fullHeight,
  halfHeight,
  bottom,
  header,
  children,
}: {
  /** The tallest the sheet gets. */
  fullHeight: number;
  halfHeight: number;
  /** Space the floating tab bar covers. The sheet runs behind it to the screen's edge. */
  bottom: number;
  header?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { glass, shadow, colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const halfY = Math.max(0, fullHeight - halfHeight);
  const y = useSharedValue(halfY);
  const start = useSharedValue(halfY);
  const duration = reduceMotion ? 0 : 250;

  const snap = (to: number) => {
    'worklet';
    y.value = withTiming(to, { duration });
  };
  const toggle = () => snap(y.value > halfY / 2 ? 0 : halfY);

  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = y.value;
    })
    .onUpdate((e) => {
      y.value = Math.min(halfY, Math.max(0, start.value + e.translationY));
    })
    .onEnd((e) => {
      const goingUp = e.velocityY < -300 || (e.velocityY < 300 && y.value < halfY / 2);
      snap(goingUp ? 0 : halfY);
    });
  const tap = Gesture.Tap().onEnd(() => runOnJS(toggle)());

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  // Keeps the end of the list above the tab bar at either height.
  const bodyStyle = useAnimatedStyle(() => ({ paddingBottom: bottom + y.value }));

  return (
    <Animated.View
      className="absolute inset-x-0 overflow-hidden rounded-t-sheet"
      style={[
        {
          bottom: 0,
          height: fullHeight + bottom,
          backgroundColor: glass.fill,
          borderColor: glass.line,
          borderWidth: 1,
        },
        shadow,
        style,
      ]}
    >
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel={t('plan.sheetHandle')}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) =>
              snap(e.nativeEvent.actionName === 'increment' ? 0 : halfY)
            }
            className="items-center pb-2 pt-3"
          >
            <View className="h-1.5 w-10 rounded-full" style={{ backgroundColor: colors.line }} />
          </Pressable>
          {header}
        </View>
      </GestureDetector>
      <Animated.View className="flex-1" style={bodyStyle}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}
