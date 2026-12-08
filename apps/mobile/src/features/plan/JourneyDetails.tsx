import type { Journey, Leg } from '@loopi/api-client';
import { ArrowLeftIcon, PersonSimpleWalkIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { TicketCard } from '../tickets/TicketCard';
import { formatClock, formatDuration, minutes } from './journeys';
import { useDurationWords } from './JourneyCard';
import { LineBadge } from './LineBadge';
import { lineColor } from './line-colors';

/**
 * Route details (screen 10): the timeline of walks and rides, then the ticket
 * card. Buying the ticket, or tapping Start trip with one held, starts the trip.
 */
export function JourneyDetails({
  journey,
  fromLabel,
  toLabel,
  onBack,
  now,
}: {
  journey: Journey;
  fromLabel: string;
  toLabel: string;
  onBack: () => void;
  now: Date;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const words = useDurationWords();
  const clock = (iso: string) => formatClock(iso, i18n.language);

  return (
    <View>
      <View className="mb-4 flex-row items-center" style={{ gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('plan.allRoutes')}
          onPress={onBack}
          hitSlop={8}
          className="h-11 w-11 items-center justify-center rounded-full bg-field"
        >
          <ArrowLeftIcon size={20} color={colors.text} />
        </Pressable>
        <View className="flex-1">
          <Text weight="black" accessibilityRole="header" className="text-xl">
            {formatDuration(journey.duration_seconds, words)}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('plan.departArrive', {
              depart: clock(journey.departure_time),
              arrive: clock(journey.arrival_time),
            })}
            {' · '}
            {t('plan.walkMeters', { count: journey.walk_distance_meters })}
          </Text>
        </View>
      </View>

      {journey.legs.map((leg, i) => (
        <LegRow
          key={i}
          leg={leg}
          first={i === 0}
          last={i === journey.legs.length - 1}
          fromName={leg.from.name ?? (i === 0 ? fromLabel : t('plan.yourStop'))}
          toName={leg.to.name ?? (i === journey.legs.length - 1 ? toLabel : t('plan.yourStop'))}
          clock={clock}
        />
      ))}

      <TicketCard journey={journey} toLabel={toLabel} now={now} />
    </View>
  );
}

/** One leg: its start time and place, then what happens on the way. */
function LegRow({
  leg,
  first,
  last,
  fromName,
  toName,
  clock,
}: {
  leg: Leg;
  first: boolean;
  last: boolean;
  fromName: string;
  toName: string;
  clock: (iso: string) => string;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const walk = leg.mode === 'walk';
  const lineTint = leg.line ? lineColor(leg.line.color).color : colors.textMuted;
  const stopCount = leg.stops.length + 1;

  return (
    <View>
      <Stop time={clock(leg.departure_time)} name={fromName} strong={first || !walk} />
      <View className="flex-row" style={{ minHeight: 56 }}>
        <View className="w-14" />
        <View className="w-6 items-center">
          <View
            className="flex-1"
            style={
              walk
                ? { borderLeftWidth: 3, borderStyle: 'dotted', borderColor: colors.textMuted }
                : { width: 6, borderRadius: 3, backgroundColor: lineTint }
            }
          />
        </View>
        <View className="flex-1 justify-center py-3 pl-3" style={{ gap: 6 }}>
          {walk ? (
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <PersonSimpleWalkIcon size={18} color={colors.textMuted} />
              <Text weight="semibold" className="text-[14px] text-text-muted">
                {t('plan.walkFor', {
                  minutes: minutes(leg.duration_seconds),
                  meters: leg.distance_meters,
                })}
              </Text>
            </View>
          ) : (
            <>
              <View className="flex-row items-center" style={{ gap: 8 }}>
                <LineBadge leg={leg} />
                {leg.headsign ? (
                  <Text weight="bold" numberOfLines={1} className="flex-1 text-[14px]">
                    {t('plan.towards', { headsign: leg.headsign })}
                  </Text>
                ) : null}
              </View>
              <Text weight="semibold" className="text-[13px] text-text-muted">
                {t('plan.stopsFor', { count: stopCount, minutes: minutes(leg.duration_seconds) })}
              </Text>
            </>
          )}
        </View>
      </View>
      {last ? <Stop time={clock(leg.arrival_time)} name={toName} strong /> : null}
    </View>
  );
}

function Stop({ time, name, strong }: { time: string; name: string; strong: boolean }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center">
      <Text weight="bold" className="w-14 text-[14px]">
        {time}
      </Text>
      <View className="w-6 items-center">
        <View
          className="h-3.5 w-3.5 rounded-full bg-surface"
          style={{ borderWidth: 3, borderColor: strong ? colors.text : colors.textMuted }}
        />
      </View>
      <Text
        weight={strong ? 'extrabold' : 'semibold'}
        numberOfLines={2}
        className="flex-1 pl-3 text-[15px]"
      >
        {name}
      </Text>
    </View>
  );
}
