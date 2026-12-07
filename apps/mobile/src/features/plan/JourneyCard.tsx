import type { Journey } from '@loopi/api-client';
import { CaretRightIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { formatClock, formatDuration, leavesInMinutes } from './journeys';
import { TripBar } from './LineBadge';

export function useDurationWords() {
  const { t } = useTranslation();
  return {
    hours: (h: number) => t('plan.hours', { count: h }),
    minutes: (m: number) => t('plan.minutes', { count: m }),
  };
}

/**
 * One route on Route options (screen 9): duration, times, a note and the trip
 * bar. The Best one has a lime border. Opens Route details.
 */
export function JourneyCard({
  journey,
  now,
  onPress,
}: {
  journey: Journey;
  now: Date;
  onPress: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const words = useDurationWords();
  const duration = formatDuration(journey.duration_seconds, words);
  const depart = formatClock(journey.departure_time, i18n.language);
  const arrive = formatClock(journey.arrival_time, i18n.language);
  const leaveIn = leavesInMinutes(journey, now);
  const note =
    leaveIn === 0
      ? t('plan.leaveNow')
      : leaveIn < 60
        ? t('plan.leaveIn', { count: leaveIn })
        : journey.transfers > 0
          ? t('plan.changes', { count: journey.transfers })
          : t('plan.noChanges');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        journey.best ? t('plan.best') : '',
        duration,
        t('plan.departArrive', { depart, arrive }),
        note,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('plan.openDetails')}
      onPress={onPress}
      className="flex-row items-center rounded-card bg-surface p-4 active:opacity-80"
      style={{
        borderWidth: journey.best ? 2 : 1,
        borderColor: journey.best ? colors.primary : colors.line,
        gap: 12,
      }}
    >
      <View className="flex-1" style={{ gap: 8 }}>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Text weight="black" className="text-lg">
            {duration}
          </Text>
          {journey.best ? (
            <View className="rounded-full bg-primary px-2 py-0.5">
              <Text weight="extrabold" className="text-[11px] uppercase text-ink">
                {t('plan.best')}
              </Text>
            </View>
          ) : null}
          <View className="flex-1" />
          <Text weight="bold" className="text-[15px]">
            {depart} – {arrive}
          </Text>
        </View>
        <TripBar journey={journey} />
        <Text weight="semibold" className="text-[13px] text-text-muted">
          {note}
        </Text>
      </View>
      <CaretRightIcon size={18} color={colors.textMuted} />
    </Pressable>
  );
}
