import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import { type ComponentProps, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { BAR_MAX_WIDTH, BAR_SIDE_MARGIN, pillFrame } from './tab-layout';
import {
  CalendarIcon,
  MapIcon,
  SettingsIcon,
  type TabIcon,
  TicketIcon,
  UserIcon,
} from './tab-icons';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Solar Bold: rounded solid icons, white on the dark bar, each over its label.
const tabs: Record<string, { icon: TabIcon; label: string }> = {
  index: { icon: MapIcon, label: 'tabs.plan' },
  schedule: { icon: CalendarIcon, label: 'tabs.schedule' },
  tickets: { icon: TicketIcon, label: 'tabs.tickets' },
  settings: { icon: SettingsIcon, label: 'tabs.settings' },
  profile: { icon: UserIcon, label: 'tabs.profile' },
};

/**
 * The bar's height without the safe-area padding under it: a 52 tab (icon
 * and label) and the padding round it. Floating buttons such as Locate sit
 * above it.
 */
export const TAB_BAR_HEIGHT = 60;

/**
 * The gap under the floating tab bar. It sits a little into the home
 * indicator's safe area, as floating bars do, but never closer than 12.
 */
export function tabBarGap(safeBottom: number): number {
  return Math.max(safeBottom - 14, 12);
}

/** The icons' size: a little under the 24 grid, so they sit light in the bar. */
const ICON_SIZE = 22;

/** A tab's height: the icon over its label. */
const TAB_HEIGHT = 52;

/** How long the selection takes to slide to the tapped tab (motion table: 200–300 ms). */
const SLIDE_MS = 280;

/**
 * The floating tab bar, as wide as the ticket pill above it: dark grey and
 * see-through, five equal tabs with a solid white icon over a short label.
 * The selected tab sits under a pill of clear glass, which slides to a newly
 * selected tab. With reduce motion it moves at once.
 *
 * On iOS 26 the pill is Apple's Liquid Glass; elsewhere it is drawn by
 * hand: a see-through fill with a sheen and a bright rim.
 */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { tabBar, shadow } = useTheme();
  const reduceMotion = useReducedMotion();
  const liquid = isLiquidGlassAvailable();
  const count = state.routes.length;
  // Where the selection is: a tab index, or between two while it slides.
  const position = useSharedValue(state.index);
  const width = useSharedValue(0);

  useEffect(() => {
    position.set(
      reduceMotion
        ? state.index
        : withTiming(state.index, { duration: SLIDE_MS, easing: Easing.out(Easing.cubic) }),
    );
  }, [state.index, reduceMotion, position]);

  const lensStyle = useAnimatedStyle(() => {
    const frame = pillFrame(position.value, count, width.value);
    return { left: frame.x, width: frame.width };
  });

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 items-center"
      style={{ paddingBottom: tabBarGap(insets.bottom), paddingHorizontal: BAR_SIDE_MARGIN }}
    >
      <View
        className="w-full rounded-full p-1"
        style={[{ backgroundColor: tabBar.fill, maxWidth: BAR_MAX_WIDTH }, shadow]}
      >
        <View
          accessibilityRole="tablist"
          className="flex-row"
          onLayout={(e) => width.set(e.nativeEvent.layout.width)}
        >
          <Animated.View
            pointerEvents="none"
            className="absolute left-0 top-0"
            style={[{ height: TAB_HEIGHT }, lensStyle]}
          >
            {liquid ? (
              // The bar is plain, so the lens can be real glass (glass can't sit in glass).
              <GlassView
                glassEffectStyle="clear"
                style={{ flex: 1, borderRadius: TAB_HEIGHT / 2 }}
              />
            ) : (
              <View
                style={{
                  flex: 1,
                  borderRadius: TAB_HEIGHT / 2,
                  overflow: 'hidden',
                  backgroundColor: tabBar.lens.fill,
                  borderColor: tabBar.lens.line,
                  borderWidth: 1,
                }}
              >
                <LinearGradient
                  colors={tabBar.lens.sheen}
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '55%' }}
                />
              </View>
            )}
          </Animated.View>
          {state.routes.map((route, index) => {
            const tab = tabs[route.name];
            if (!tab) return null;
            const selected = state.index === index;
            const TabIcon = tab.icon;
            const color = selected ? tabBar.icon : tabBar.iconIdle;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityLabel={t(tab.label)}
                accessibilityState={{ selected }}
                onPress={() => {
                  const event = emitter.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!selected && !event.defaultPrevented) {
                    void Haptics.selectionAsync();
                    navigateToTab(route.key);
                  }
                }}
                className="flex-1 items-center justify-center rounded-full"
                style={{ height: TAB_HEIGHT, gap: 2 }}
              >
                <TabIcon size={ICON_SIZE} color={color} />
                <Text
                  weight="bold"
                  numberOfLines={1}
                  importantForAccessibility="no"
                  className="text-[11px]"
                  style={{ color }}
                >
                  {t(tab.label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
