import { CheckCircleIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';

import { useReduceMotion } from '@/core/preferences';
import { Button } from '@/design/components/Button';
import { GlassSurface } from '@/design/components/GlassSurface';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock, formatDuration } from '@/features/plan/journeys';
import { useDurationWords } from '@/features/plan/JourneyCard';
import { ticketTiming } from '@/features/wallet/timing';
import { useActiveCredentials, useNow } from '@/features/wallet/useWallet';

import { arrivalStats, formatDistance } from './arrival';
import { type Arrival, dismissArrival } from './live-trip';

/**
 * "You've arrived" (screen 12): the trip's time and distances, the ticket's
 * time left, and Done back to the map.
 */
export function ArrivalSheet({ arrival, bottom }: { arrival: Arrival; bottom: number }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const words = useDurationWords();
  const credential = useActiveCredentials()[0];
  const now = useNow(15_000);
  const stats = arrivalStats(arrival.journey, arrival.at);
  const timing = credential
    ? ticketTiming(credential.validFrom, credential.validUntil, now)
    : undefined;

  const tiles = [
    { label: t('arrival.tripTime'), value: formatDuration(stats.tripSeconds, words) },
    { label: t('arrival.byBus'), value: formatDistance(stats.rideMeters, i18n.language) },
    { label: t('arrival.walked'), value: formatDistance(stats.walkMeters, i18n.language) },
  ];

  return (
    <Animated.View
      entering={reduceMotion ? FadeIn.duration(200) : SlideInDown.springify().damping(18)}
      className="absolute inset-x-0 px-3"
      style={{ bottom }}
    >
      <GlassSurface className="rounded-sheet p-5" style={{ gap: 16 }}>
        <View className="flex-row items-center" style={{ gap: 12 }}>
          <CheckCircleIcon size={36} weight="fill" color={colors.accent} />
          <View className="flex-1" accessible accessibilityRole="header">
            <Text weight="extrabold" className="text-[22px]">
              {t('trip.arrived')}
            </Text>
            <Text weight="semibold" className="text-[14px] text-text-muted" numberOfLines={2}>
              {stats.minutesEarly > 0
                ? t('arrival.early', { place: arrival.toLabel, count: stats.minutesEarly })
                : t('arrival.at', {
                    place: arrival.toLabel,
                    time: formatClock(new Date(arrival.at).toISOString(), i18n.language),
                  })}
            </Text>
          </View>
        </View>
        <View className="flex-row" style={{ gap: 8 }}>
          {tiles.map((tile) => (
            <View
              key={tile.label}
              accessible
              accessibilityLabel={`${tile.label}: ${tile.value}`}
              className="flex-1 rounded-field bg-field px-3 py-3"
            >
              <Text weight="extrabold" className="text-[17px]" numberOfLines={1}>
                {tile.value}
              </Text>
              <Text weight="semibold" className="text-[12px] text-text-muted" numberOfLines={1}>
                {tile.label}
              </Text>
            </View>
          ))}
        </View>
        {timing ? (
          <Text weight="semibold" className="text-[14px] text-text-muted">
            {t('arrival.ticketLeft', {
              left: t(`tickets.left.${timing.left.unit}`, { count: timing.left.count }),
            })}
          </Text>
        ) : null}
        <Button label={t('arrival.done')} onPress={dismissArrival} />
      </GlassSurface>
    </Animated.View>
  );
}
