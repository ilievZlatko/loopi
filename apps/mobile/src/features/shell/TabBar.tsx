import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { Tabs } from 'expo-router';
import { type ComponentProps, type ReactNode, useEffect } from 'react';
import {
  Calendar03Icon,
  CustomizeIcon,
  MapsLocation02Icon,
  Ticket01Icon,
  UserCircleIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react-native';
import { useTranslation } from 'react-i18next';
import { type LayoutChangeEvent, Pressable, View } from 'react-native';
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { pillFrame, tabFrame } from './tab-layout';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

// Hugeicons Stroke Rounded: soft, rounded line icons for the tab bar.
const tabs: Record<string, { icon: IconSvgElement; label: string }> = {
  index: { icon: MapsLocation02Icon, label: 'tabs.plan' },
  schedule: { icon: Calendar03Icon, label: 'tabs.schedule' },
  tickets: { icon: Ticket01Icon, label: 'tabs.tickets' },
  settings: { icon: CustomizeIcon, label: 'tabs.settings' },
  profile: { icon: UserCircleIcon, label: 'tabs.profile' },
};

/**
 * The pill's height without the safe-area padding under it: 24 icon, label,
 * padding and border. Floating buttons such as Locate sit above it.
 */
export const TAB_BAR_HEIGHT = 72;

/**
 * The gap under the floating tab bar. It sits a little into the home
 * indicator's safe area, as floating bars do, but never closer than 12.
 */
export function tabBarGap(safeBottom: number): number {
  return Math.max(safeBottom - 14, 12);
}

/** Space between the tabs. */
const GAP = 2;

/** How long the pill takes to slide to the tapped tab (motion table: 200–300 ms). */
const SLIDE_MS = 280;

/**
 * The floating pill tab bar, as wide as the cards over the map (16 in from
 * each edge). The selected tab is a wider lime pill with a bolder icon; the
 * pill slides to a newly selected tab, and the tabs make room as it goes.
 * With reduce motion it moves at once.
 *
 * On iOS 26 the bar is Apple's Liquid Glass with a see-through lime pill;
 * elsewhere the bar is frosted and the pill a lime glass gradient.
 */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, glass, glassPill } = useTheme();
  const reduceMotion = useReducedMotion();
  const liquid = isLiquidGlassAvailable();
  const count = state.routes.length;
  // Where the selection is: a tab index, or between two while it slides.
  const position = useSharedValue(state.index);
  // The row's inner width, once laid out; 0 until then.
  const rowWidth = useSharedValue(0);

  useEffect(() => {
    position.set(
      reduceMotion
        ? state.index
        : withTiming(state.index, { duration: SLIDE_MS, easing: Easing.out(Easing.cubic) }),
    );
  }, [state.index, reduceMotion, position]);

  const pillStyle = useAnimatedStyle(() => {
    if (rowWidth.value === 0) return { opacity: 0 };
    const frame = pillFrame(position.value, count, rowWidth.value, GAP);
    return { opacity: 1, left: frame.x, width: frame.width };
  });

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 px-4"
      style={{ paddingBottom: tabBarGap(insets.bottom) }}
    >
      <Bar liquid={liquid} style={{ backgroundColor: glass.fill, borderColor: glass.line }}>
        <View
          accessibilityRole="tablist"
          className="flex-row"
          style={{ gap: GAP }}
          onLayout={(e: LayoutChangeEvent) => {
            rowWidth.set(e.nativeEvent.layout.width);
          }}
        >
          <Animated.View
            pointerEvents="none"
            className="absolute bottom-0 top-0 rounded-full"
            style={[
              !liquid && {
                backgroundColor: glassPill.fill[1],
                borderColor: glassPill.line,
                borderWidth: 1,
                shadowColor: glassPill.glow,
                shadowOpacity: 0.35,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
              },
              pillStyle,
            ]}
          >
            {liquid ? (
              // Glass can't sit inside glass, so on the Liquid Glass bar the
              // pill is see-through lime with a bright rim, as iOS draws its own.
              <View
                style={{
                  flex: 1,
                  borderRadius: 999,
                  backgroundColor: glassPill.fill[1],
                  borderColor: glassPill.line,
                  borderWidth: 1,
                }}
              />
            ) : (
              // Lime glass by hand: a sheen into see-through lime.
              <LinearGradient
                colors={glassPill.fill}
                locations={[0, 0.55, 1]}
                style={{ flex: 1, borderRadius: 999 }}
              />
            )}
          </Animated.View>
          {state.routes.map((route, index) => {
            const tab = tabs[route.name];
            if (!tab) return null;
            const selected = state.index === index;
            const label = t(tab.label);
            return (
              <TabItem
                key={route.key}
                index={index}
                count={count}
                position={position}
                rowWidth={rowWidth}
              >
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={label}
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
                  className="items-center rounded-full px-1 py-2"
                >
                  {/* The free set has no filled style: selected is a bolder stroke. */}
                  <HugeiconsIcon
                    icon={tab.icon}
                    size={24}
                    strokeWidth={selected ? 2 : 1.5}
                    color={selected ? colors.ink : colors.textMuted}
                  />
                  <Text
                    weight={selected ? 'extrabold' : 'bold'}
                    className="mt-0.5 text-[11px]"
                    style={{ color: selected ? colors.ink : colors.textMuted }}
                    numberOfLines={1}
                  >
                    {label}
                  </Text>
                </Pressable>
              </TabItem>
            );
          })}
        </View>
      </Bar>
    </View>
  );
}

/** One tab's slot, its width following the sliding selection. */
function TabItem({
  index,
  count,
  position,
  rowWidth,
  children,
}: {
  index: number;
  count: number;
  position: SharedValue<number>;
  rowWidth: SharedValue<number>;
  children: ReactNode;
}) {
  // The row's width comes from the bar, not the tabs, so it is known from
  // the first layout; until then (one frame) the tabs have no width.
  const style = useAnimatedStyle(() => ({
    width:
      rowWidth.value === 0 ? 0 : tabFrame(index, position.value, count, rowWidth.value, GAP).width,
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The bar itself: Liquid Glass where iOS has it, frosted glass with a shadow elsewhere. */
function Bar({
  liquid,
  style,
  children,
}: {
  liquid: boolean;
  style: { backgroundColor: string; borderColor: string };
  children: ReactNode;
}) {
  const { shadow } = useTheme();
  if (liquid) {
    return (
      <GlassView glassEffectStyle="regular" style={{ borderRadius: 999, padding: 6 }}>
        {children}
      </GlassView>
    );
  }
  return (
    <View className="rounded-full p-1.5" style={[style, { borderWidth: 1 }, shadow]}>
      {children}
    </View>
  );
}
