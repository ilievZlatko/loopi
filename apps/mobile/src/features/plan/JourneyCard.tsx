import type { Journey } from '@loopi/api-client';
import { CaretRightIcon, CheckCircleIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatPrice } from '@/features/tickets/tickets';
import type { RideTicket } from '@/features/tickets/useRideTicket';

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
 * One route on Route options (screen 9): duration, times, a note, the trip
 * bar and the price of its best ticket, or "You're covered" when a held
 * ticket lasts the ride. It lifts off the sheet on a soft shadow; the Best one has a lavender border. Opens Route details.
 */
export function JourneyCard({
  journey,
  now,
  ticket,
  onPress,
}: {
  journey: Journey;
  now: Date;
  ticket: RideTicket;
  onPress: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, cardShadow } = useTheme();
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
  const price =
    ticket.kind === 'buy' ? formatPrice(ticket.product.price_cents, i18n.language) : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        journey.best ? t('plan.best') : '',
        duration,
        t('plan.departArrive', { depart, arrive }),
        note,
        ticket.kind === 'covered' ? t('plan.covered') : price,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('plan.openDetails')}
      onPress={onPress}
      className="flex-row items-center rounded-card bg-surface p-4 active:opacity-80"
      style={[
        { gap: 12 },
        cardShadow,
        journey.best ? { borderWidth: 2, borderColor: colors.primary } : null,
      ]}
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
        <View className="flex-row items-center justify-between" style={{ gap: 8 }}>
          <Text weight="semibold" className="flex-1 text-[13px] text-text-muted">
            {note}
          </Text>
          {ticket.kind === 'covered' ? (
            <View
              className="flex-row items-center rounded-full bg-primary-soft px-2.5 py-1"
              style={{ gap: 4 }}
            >
              <CheckCircleIcon size={14} weight="fill" color={colors.primaryText} />
              <Text weight="extrabold" className="text-[12px] text-primary-text">
                {t('plan.covered')}
              </Text>
            </View>
          ) : price ? (
            <Text weight="extrabold" className="text-[14px]">
              {price}
            </Text>
          ) : null}
        </View>
      </View>
      <CaretRightIcon size={18} color={colors.textMuted} />
    </Pressable>
  );
}
