import * as Haptics from 'expo-haptics';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import {
  CalendarDots,
  GearSix,
  type Icon,
  MapTrifold,
  Ticket,
  UserCircle,
} from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabs: Record<string, { icon: Icon; label: string }> = {
  index: { icon: MapTrifold, label: 'tabs.plan' },
  schedule: { icon: CalendarDots, label: 'tabs.schedule' },
  tickets: { icon: Ticket, label: 'tabs.tickets' },
  settings: { icon: GearSix, label: 'tabs.settings' },
  profile: { icon: UserCircle, label: 'tabs.profile' },
};

/**
 * The pill's height without the safe-area padding under it: 22 icon, label,
 * padding and border. Floating buttons such as Locate sit above it.
 */
export const TAB_BAR_HEIGHT = 70;

/**
 * The gap under the floating tab bar. It sits a little into the home
 * indicator's safe area, as floating bars do, but never closer than 12.
 */
export function tabBarGap(safeBottom: number): number {
  return Math.max(safeBottom - 14, 12);
}

/**
 * The floating frosted pill tab bar, as wide as the cards over the map
 * (16 in from each edge). The selected tab is a lime pill with a filled icon.
 */
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors, glass, shadow } = useTheme();
  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 bottom-0 px-4"
      style={{ paddingBottom: tabBarGap(insets.bottom) }}
    >
      <View
        accessibilityRole="tablist"
        className="flex-row rounded-full p-1.5"
        style={[
          { backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1, gap: 2 },
          shadow,
        ]}
      >
        {state.routes.map((route, index) => {
          const tab = tabs[route.name];
          if (!tab) return null;
          const selected = state.index === index;
          const TabIcon = tab.icon;
          const label = t(tab.label);
          return (
            <Pressable
              key={route.key}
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
              className={`flex-1 items-center rounded-full px-1 py-2 ${selected ? 'bg-primary' : ''}`}
            >
              <TabIcon
                size={22}
                weight={selected ? 'fill' : 'regular'}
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
          );
        })}
      </View>
    </View>
  );
}
