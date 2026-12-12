import { CheckIcon, XIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { FrostedSurface } from '@/design/components/Frosted';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { radius } from '@/design/tokens';
import { formatClock } from '@/features/plan/journeys';
import { LineBadge } from '@/features/plan/LineBadge';
import { useRiderPosition, useTrip } from '@/features/plan/trip-store';

import type { BoardingQuestion } from './boarding';
import { markBoarded } from './live-trip';

/**
 * Under the trip card when a bus is due (screen 11): "Did you get on 409?"
 * with I'm on board, which stops asking, and I missed it, which ends the
 * trip and shows the ways on from the stop.
 */
export function BoardingCheck({ question }: { question: BoardingQuestion }) {
  const { t, i18n } = useTranslation();
  const { colors, glassControl } = useTheme();
  const { leg, index } = question;
  const line = leg.line?.name ?? '';
  const stop = leg.from.name ?? t('plan.yourStop');

  return (
    <FrostedSurface radius={radius.card} className="px-4 py-3" style={{ gap: 10 }}>
      <View className="flex-row items-center" style={{ gap: 12 }} accessible>
        <LineBadge leg={leg} />
        <View className="flex-1">
          <Text weight="extrabold" accessibilityRole="header" className="text-[16px]">
            {t('trip.boardQuestion', { line })}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('trip.boardFrom', {
              stop,
              time: formatClock(leg.departure_time, i18n.language),
            })}
          </Text>
        </View>
      </View>
      <View className="flex-row" style={{ gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => markBoarded(index)}
          className="h-11 flex-1 flex-row items-center justify-center rounded-full bg-cta active:opacity-80"
          style={{ gap: 6 }}
        >
          <CheckIcon size={18} weight="bold" color={colors.onCta} />
          <Text weight="extrabold" className="text-[15px] text-on-cta">
            {t('trip.onBoard')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            useTrip
              .getState()
              .missedRide(leg, stop, useRiderPosition.getState().position, Date.now())
          }
          className="h-11 flex-1 flex-row items-center justify-center rounded-full active:opacity-80"
          style={{ gap: 6, backgroundColor: glassControl }}
        >
          <XIcon size={18} weight="bold" color={colors.text} />
          <Text weight="extrabold" className="text-[15px]">
            {t('trip.missedIt')}
          </Text>
        </Pressable>
      </View>
    </FrostedSurface>
  );
}
