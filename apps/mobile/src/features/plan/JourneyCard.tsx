import type { Journey } from '@loopi/api-client';
import { CaretRightIcon, CheckCircleIcon, TicketIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatPrice } from '@/features/tickets/tickets';
import type { RideTicket } from '@/features/tickets/useRideTicket';

import { formatClock, formatDuration, leavesInMinutes, rides, waitSeconds } from './journeys';
import type { Missed } from './trip-store';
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
 * The note says how long the rider waits at stops. After a missed bus it
 * counts from then, and the next bus of the missed line is tagged.
 * With onBuy, the price is a Buy button (and a screen reader action).
 */
export function JourneyCard({
  journey,
  now,
  ticket,
  missed,
  onPress,
  onBuy,
}: {
  journey: Journey;
  now: Date;
  ticket: RideTicket;
  missed?: Missed;
  onPress: () => void;
  /** Buys its best ticket and starts the trip, without opening details. */
  onBuy?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, cardShadow } = useTheme();
  const words = useDurationWords();
  const duration = formatDuration(journey.duration_seconds, words);
  const depart = formatClock(journey.departure_time, i18n.language);
  const arrive = formatClock(journey.arrival_time, i18n.language);
  const leaveIn = leavesInMinutes(journey, now);
  const wait = Math.floor(waitSeconds(journey, missed?.at) / 60);
  const walk = Math.floor(journey.walk_seconds / 60);
  const plain =
    leaveIn === 0
      ? t('plan.leaveNow')
      : leaveIn < 60
        ? t('plan.leaveIn', { count: leaveIn })
        : journey.transfers > 0
          ? t('plan.changes', { count: journey.transfers })
          : t('plan.noChanges');
  const note = missed
    ? [
        wait > 0 ? t('plan.waitMinutes', { minutes: wait }) : t('plan.leaveNow'),
        walk > 0 ? t('plan.walkMinutes', { minutes: walk }) : undefined,
      ]
        .filter(Boolean)
        .join(' · ')
    : wait > 0
      ? `${plain} · ${t('plan.waitMinutes', { minutes: wait })}`
      : plain;
  const firstRide = rides(journey)[0];
  const sameLine =
    missed !== undefined &&
    firstRide?.line?.name === missed.line &&
    firstRide.from.name === missed.stop;
  const tag = sameLine
    ? t('plan.nextLine', { line: missed.line })
    : journey.best && !missed
      ? t('plan.best')
      : undefined;
  const price =
    ticket.kind === 'buy' ? formatPrice(ticket.product.price_cents, i18n.language) : undefined;
  const buy = price !== undefined && onBuy !== undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        tag ?? '',
        duration,
        t('plan.departArrive', { depart, arrive }),
        note,
        ticket.kind === 'covered' ? t('plan.covered') : price,
      ]
        .filter(Boolean)
        .join(', ')}
      accessibilityHint={t('plan.openDetails')}
      accessibilityActions={
        buy ? [{ name: 'buy', label: t('plan.buyRoute', { price }) }] : undefined
      }
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'buy') onBuy?.();
      }}
      onPress={onPress}
      className="flex-row items-center rounded-card bg-surface p-4 active:opacity-80"
      style={[
        { gap: 12 },
        cardShadow,
        tag ? { borderWidth: 2, borderColor: colors.primary } : null,
      ]}
    >
      <View className="flex-1" style={{ gap: 8 }}>
        <View className="flex-row items-center" style={{ gap: 8 }}>
          <Text weight="black" className="text-lg">
            {duration}
          </Text>
          {tag ? (
            <View className="rounded-full bg-primary px-2 py-0.5">
              <Text weight="extrabold" className="text-[11px] uppercase text-ink">
                {tag}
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
          ) : buy ? (
            <Pressable
              accessible={false}
              onPress={onBuy}
              hitSlop={8}
              className="h-9 flex-row items-center rounded-full bg-accent px-3.5 active:scale-[0.97]"
              style={{ gap: 6 }}
            >
              <TicketIcon size={15} weight="bold" color={colors.onAccent} />
              <Text weight="extrabold" className="text-[13px] text-on-accent">
                {t('plan.buyPrice', { price })}
              </Text>
            </Pressable>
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
