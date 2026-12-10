import { BlurView } from 'expo-blur';
import { useReduceMotion } from '@/core/preferences';
import { router } from 'expo-router';
import { TicketIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { TAB_BAR_HEIGHT, tabBarGap } from '@/features/shell/TabBar';
import { BAR_MAX_WIDTH, BAR_SIDE_MARGIN } from '@/features/shell/tab-layout';
import { useProductText } from '@/features/tickets/ProductIcon';

import { CountdownRing } from './CountdownRing';
import { PILL_HEIGHT, usePillShown } from './pill';
import { ticketTiming } from './timing';
import { useActiveCredentials, useNow } from './useWallet';

/** Where the pill's bottom edge sits: just above the tab bar. */
export function pillBottom(safeBottom: number): number {
  return tabBarGap(safeBottom) + TAB_BAR_HEIGHT + 8;
}

/**
 * The running ticket, floating above the tab bar on every tab: time left on
 * a ring and a button to the QR code. Works offline.
 */
export function ActiveTicketPill() {
  const { t } = useTranslation();
  const { colors, shadow, tabBar } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const shown = usePillShown();
  const credential = useActiveCredentials()[0];
  const now = useNow(15_000);
  const productText = useProductText();
  if (!shown || !credential) return null;

  const { name } = productText(credential.productCode);
  const riders = credential.ticketIds.length;
  const timing = ticketTiming(credential.validFrom, credential.validUntil, now);
  const left = t(`tickets.left.${timing.left.unit}`, { count: timing.left.count });
  const open = () => router.push('/active-ticket');

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.duration(220)}
      exiting={reduceMotion ? undefined : FadeOutDown.duration(180)}
      pointerEvents="box-none"
      className="absolute inset-x-0 items-center"
      style={{ bottom: pillBottom(insets.bottom), paddingHorizontal: BAR_SIDE_MARGIN }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('wallet.pillLabel', { name, left })}
        onPress={open}
        // Frosted like the tab bar below it: the same blur, tint and rim.
        className="w-full flex-row items-center rounded-full pl-2 pr-2 active:opacity-90"
        style={[shadow, { height: PILL_HEIGHT, gap: 12, maxWidth: BAR_MAX_WIDTH }]}
      >
        <BlurView
          intensity={40}
          tint={tabBar.blur}
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 999,
              overflow: 'hidden',
              backgroundColor: tabBar.fill,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: tabBar.line,
            },
          ]}
        />
        <CountdownRing size={48} stroke={7} progress={timing.progress}>
          <TicketIcon size={20} weight="duotone" color={colors.text} />
        </CountdownRing>
        <View className="flex-1">
          <Text weight="extrabold" numberOfLines={1} className="text-[15px]">
            {name}
            {riders > 1 ? ` · ${t('tickets.ridersCount', { count: riders })}` : ''}
          </Text>
          <Text weight="semibold" numberOfLines={1} className="text-[13px] text-text-muted">
            {left}
          </Text>
        </View>
        <View className="h-12 items-center justify-center rounded-full bg-cta px-5">
          <Text weight="semibold" className="text-[15px] text-on-cta">
            {t('wallet.show')}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
