import { createContext, type ReactNode, useContext, useEffect } from 'react';
import { useReduceMotion } from '@/core/preferences';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/design/theme';

import { nearestStop } from './sheet-stops';

const TabBarSpace = createContext(0);

/**
 * Space to leave under the sheet's scrolling content, so its end can scroll
 * above the floating tab bar while the rest runs behind it.
 */
export function useSheetBottomSpace(): number {
  return useContext(TabBarSpace);
}

/**
 * The bottom sheet for routes (screens 9 and 10). It rests at one of three
 * heights: small (just the header, the map in view), half and full. It
 * opens at half height and is dragged between them by its handle and
 * header; a tap on the handle steps it up, and from full back to half.
 * The body scrolls. With reduce motion it snaps without sliding.
 */
export function RouteSheet({
  fullHeight,
  halfHeight,
  smallHeight,
  bottom,
  expanded = false,
  docked = false,
  header,
  children,
}: {
  /** The tallest the sheet gets. */
  fullHeight: number;
  halfHeight: number;
  /** The lowest the sheet rests: enough for the handle and the header. */
  smallHeight: number;
  /** Space the floating tab bar covers. The sheet runs behind it to the screen's edge. */
  bottom: number;
  /**
   * Opens the sheet to full height when it turns true (route details, so
   * Buy is in view) and back to half height when it turns false. The rider
   * can still drag it in between.
   */
  expanded?: boolean;
  /**
   * A fixed panel at full height instead of a sheet you drag: the open Duo's
   * left column, where the map has its own pane (scope, section 7.2).
   */
  docked?: boolean;
  header?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { shadow, colors, sheet } = useTheme();
  const reduceMotion = useReduceMotion();
  const smallY = Math.max(0, fullHeight - smallHeight);
  const halfY = Math.min(smallY, Math.max(0, fullHeight - halfHeight));
  const y = useSharedValue(halfY);
  const start = useSharedValue(halfY);
  const duration = reduceMotion ? 0 : 250;

  const snap = (to: number) => {
    'worklet';
    y.value = withTiming(to, { duration });
  };
  /** One stop up (increment) or down, from the stop nearest where it is. */
  const step = (up: boolean) => {
    'worklet';
    const stops = [0, halfY, smallY];
    const at = nearestStop(y.value, stops);
    const index = stops.indexOf(at);
    snap(stops[Math.min(stops.length - 1, Math.max(0, index + (up ? -1 : 1)))]!);
  };
  // A tap steps up: small to half to full, and full back to half.
  const tap = Gesture.Tap().onEnd(() => {
    if (nearestStop(y.value, [0, halfY, smallY]) === 0) snap(halfY);
    else step(true);
  });

  const pan = Gesture.Pan()
    .onStart(() => {
      start.value = y.value;
    })
    .onUpdate((e) => {
      y.value = Math.min(smallY, Math.max(0, start.value + e.translationY));
    })
    .onEnd((e) => {
      // Where a flick would carry it, so a quick swipe goes one stop further.
      const projected = y.value + e.velocityY * 0.15;
      snap(nearestStop(projected, [0, halfY, smallY]));
    });

  useEffect(() => {
    y.value = withTiming(expanded ? 0 : halfY, { duration });
  }, [expanded, halfY, duration, y]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  // The body ends at the screen's edge at every height; the content itself
  // leaves room for the tab bar (useSheetBottomSpace).
  const bodyStyle = useAnimatedStyle(() => ({ paddingBottom: y.value }));

  if (docked) {
    return (
      <View
        className="absolute inset-x-0 overflow-hidden rounded-sheet"
        style={[{ bottom, height: fullHeight }, shadow]}
      >
        <View
          className="absolute inset-0 rounded-sheet"
          style={{ backgroundColor: sheet.fill, borderColor: sheet.line, borderWidth: 1 }}
        />
        <View className="pt-4">{header}</View>
        <View className="flex-1">
          <TabBarSpace.Provider value={0}>{children}</TabBarSpace.Provider>
        </View>
      </View>
    );
  }

  return (
    <Animated.View
      className="absolute inset-x-0 overflow-hidden rounded-t-sheet"
      style={[{ bottom: 0, height: fullHeight + bottom }, shadow, style]}
    >
      {/* Glass, so the map shows faintly through. */}
      <View
        className="absolute inset-0 rounded-t-sheet"
        style={{ backgroundColor: sheet.fill, borderColor: sheet.line, borderWidth: 1 }}
      />
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View>
          <Pressable
            accessibilityRole="adjustable"
            accessibilityLabel={t('plan.sheetHandle')}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment')}
            className="items-center pb-2 pt-3"
          >
            <View className="h-1.5 w-10 rounded-full" style={{ backgroundColor: colors.line }} />
          </Pressable>
          {header}
        </View>
      </GestureDetector>
      <Animated.View className="flex-1" style={bodyStyle}>
        <TabBarSpace.Provider value={bottom}>{children}</TabBarSpace.Provider>
      </Animated.View>
    </Animated.View>
  );
}
