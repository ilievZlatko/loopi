import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius } from '@/design/tokens';
import { useTheme } from '@/design/theme';

import { PANEL_MARGIN, type Panes, usePanes } from './panes';

/**
 * On the open Duo, a screen that opens from the left column (a line's
 * schedule, Checkout, Share, a saved place) shows in a panel on the right
 * half, with the column still in view (scope, section 7.2). A tap beside the
 * panel closes it. Elsewhere the screen shows as it does on a phone.
 */
export function PanelLayout({ children }: { children: ReactNode }) {
  const panes = usePanes();
  if (!panes.split) return children;
  return <Panel panes={panes}>{children}</Panel>;
}

function Panel({
  panes,
  children,
}: {
  panes: Extract<Panes, { split: true }>;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  return (
    <View className="flex-1">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={() => router.back()}
        style={StyleSheet.absoluteFill}
      />
      <View
        className="absolute overflow-hidden"
        style={[
          shadow,
          {
            top: PANEL_MARGIN,
            bottom: PANEL_MARGIN,
            left: panes.panel.left,
            width: panes.panel.width,
            borderRadius: radius.card,
            backgroundColor: colors.surface,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * Stack options for a screen that opens in the right panel on the open Duo:
 * see-through, so the column shows beside it, fading in. On a phone, `phone`.
 */
export function panelOptions<T extends object>(split: boolean, phone: T) {
  return split
    ? {
        presentation: 'transparentModal' as const,
        animation: 'fade' as const,
        contentStyle: { backgroundColor: 'transparent' },
      }
    : phone;
}
