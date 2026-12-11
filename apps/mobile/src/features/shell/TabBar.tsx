import { useReduceMotion } from '@/core/preferences';
import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import {
  CalendarBlankIcon,
  GearSixIcon,
  type Icon,
  MapTrifoldIcon,
  TicketIcon,
  UserIcon,
} from 'phosphor-react-native';
import { type ComponentProps, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FrostedBackdrop } from '@/design/components/Frosted';
import { useTheme } from '@/design/theme';

import { RAIL_BOTTOM, RAIL_EDGE, usePanes } from './panes';
import { BAR_SIDE_MARGIN, pillFrame } from './tab-layout';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Phosphor: thin outline icons, filled on the selected tab. The label is for screen readers.
const tabs: Record<string, { icon: Icon; label: string }> = {
  index: { icon: MapTrifoldIcon, label: 'tabs.plan' },
  schedule: { icon: CalendarBlankIcon, label: 'tabs.schedule' },
  tickets: { icon: TicketIcon, label: 'tabs.tickets' },
  settings: { icon: GearSixIcon, label: 'tabs.settings' },
  profile: { icon: UserIcon, label: 'tabs.profile' },
};

/**
 * The bar's height without the safe-area padding under it: a 52 tab and the
 * padding round it. Floating buttons such as Locate sit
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

/** The space under the column when the tabs are in the rail: only a margin. */
const RAIL_SPACE = 16;

/**
 * The space to keep at the bottom of a tab for the tab bar: the floating bar
 * and the gap above it on a phone, a margin on the open Duo, where the tabs
 * are in a rail on the left.
 */
export function useTabBarSpace(): number {
  const insets = useSafeAreaInsets();
  const panes = usePanes();
  return panes.rail ? RAIL_SPACE : tabBarGap(insets.bottom) + TAB_BAR_HEIGHT + 8;
}

/**
 * Where the floating bars (the ticket pill, the trip bar) go across the
 * screen: centred with a margin on a phone, the left column on the open Duo.
 * Their content fills it up to BAR_MAX_WIDTH.
 */
export function useBarFrame(): ViewStyle {
  const panes = usePanes();
  return panes.rail
    ? { position: 'absolute', left: panes.column.left, width: panes.column.width }
    : {
        position: 'absolute',
        left: 0,
        right: 0,
        alignItems: 'center',
        paddingHorizontal: BAR_SIDE_MARGIN,
      };
}

/** The icons' size, on the 24 grid. */
const ICON_SIZE = 24;

/** A tab's height, and the selection circle's size. */
const TAB_HEIGHT = 52;

/** The rail's tabs on the open Duo: a little larger, 6 apart, 7 from its edge. */
const RAIL_TAB = 54;
const RAIL_GAP = 6;
const RAIL_PADDING = 7;

/** How long the selection takes to slide to the tapped tab (motion table: 200–300 ms). */
const SLIDE_MS = 280;

/**
 * The floating tab bar, centred and just wide enough for its tabs: a frosted
 * glass pill (white tint, dark grey in dark) with round tabs side by side, icons only, no space
 * between them. The selected tab's icon
 * is filled, in a solid black circle (white in dark) that slides to a newly
 * selected tab. With reduce motion it moves at once.
 */
export function TabBar(props: TabBarProps) {
  const panes = usePanes();
  return panes.rail ? <TabRail {...props} /> : <FloatingTabBar {...props} />;
}

function FloatingTabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { tabBar, shadow } = useTheme();
  const reduceMotion = useReduceMotion();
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
      <View className="rounded-full p-1" style={shadow}>
        <FrostedBackdrop radius={999} />
        <View
          accessibilityRole="tablist"
          className="flex-row"
          onLayout={(e) => width.set(e.nativeEvent.layout.width)}
        >
          <Animated.View
            pointerEvents="none"
            className="absolute left-0 top-0 items-center"
            style={[{ height: TAB_HEIGHT }, lensStyle]}
          >
            <View
              style={{
                width: TAB_HEIGHT,
                height: TAB_HEIGHT,
                borderRadius: TAB_HEIGHT / 2,
                backgroundColor: tabBar.selected,
              }}
            />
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
                className="items-center justify-center rounded-full"
                style={{ width: TAB_HEIGHT, height: TAB_HEIGHT }}
              >
                <TabIcon size={ICON_SIZE} color={color} weight={selected ? 'fill' : 'light'} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/**
 * The tabs on the open Duo: the same frosted pill, upright, low on the
 * screen's right edge where the thumb rests, the selection a black circle
 * sliding up and down.
 */
function TabRail({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const { tabBar, shadow } = useTheme();
  const reduceMotion = useReduceMotion();
  const position = useSharedValue(state.index);

  useEffect(() => {
    position.set(
      reduceMotion
        ? state.index
        : withTiming(state.index, { duration: SLIDE_MS, easing: Easing.out(Easing.cubic) }),
    );
  }, [state.index, reduceMotion, position]);

  const lensStyle = useAnimatedStyle(() => ({
    top: RAIL_PADDING + position.value * (RAIL_TAB + RAIL_GAP),
  }));

  return (
    <View
      pointerEvents="box-none"
      className="absolute"
      style={{ right: RAIL_EDGE, bottom: RAIL_BOTTOM }}
    >
      <View className="rounded-full" style={[shadow, { padding: RAIL_PADDING }]}>
        <FrostedBackdrop radius={999} />
        <Animated.View
          pointerEvents="none"
          className="absolute"
          style={[
            {
              left: RAIL_PADDING,
              width: RAIL_TAB,
              height: RAIL_TAB,
              borderRadius: RAIL_TAB / 2,
              backgroundColor: tabBar.selected,
            },
            lensStyle,
          ]}
        />
        <View accessibilityRole="tablist" style={{ gap: RAIL_GAP }}>
          {state.routes.map((route, index) => {
            const tab = tabs[route.name];
            if (!tab) return null;
            const selected = state.index === index;
            const TabIcon = tab.icon;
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
                className="items-center justify-center rounded-full"
                style={{ width: RAIL_TAB, height: RAIL_TAB }}
              >
                <TabIcon
                  size={ICON_SIZE}
                  color={selected ? tabBar.icon : tabBar.iconIdle}
                  weight={selected ? 'fill' : 'light'}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
