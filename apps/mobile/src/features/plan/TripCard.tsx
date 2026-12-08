import type { Journey } from '@loopi/api-client';
import { CheckCircleIcon, PersonSimpleWalkIcon, XIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { GlassSurface } from '@/design/components/GlassSurface';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { formatClock } from './journeys';
import { LineBadge } from './LineBadge';
import { currentStep } from './trip-progress';

/**
 * The top card while a trip runs (screen 11): what to do now, when the trip
 * arrives, and End trip.
 */
export function TripCard({
  journey,
  toLabel,
  now,
  onEnd,
}: {
  journey: Journey;
  toLabel: string;
  now: number;
  onEnd: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, glassControl } = useTheme();
  const step = currentStep(journey, now);
  const left = Math.max(0, Math.ceil((Date.parse(journey.arrival_time) - now) / 60_000));
  const arrive = formatClock(journey.arrival_time, i18n.language);

  const title =
    step.kind === 'walk'
      ? step.to || step.last
        ? t('trip.walkTo', { place: step.to ?? toLabel })
        : t('trip.walkToStop')
      : step.kind === 'board'
        ? t('trip.board', {
            line: step.leg.line?.name ?? '',
            stop: step.stop ?? t('plan.yourStop'),
          })
        : step.kind === 'ride'
          ? t('trip.getOff', { stop: step.stop ?? t('plan.yourStop') })
          : t('trip.arrived');
  const detail =
    step.kind === 'board'
      ? t('trip.departsIn', {
          time: formatClock(step.departs, i18n.language),
          count: step.minutes,
        })
      : step.kind === 'arrived'
        ? t('trip.arrivedAt', { time: arrive })
        : t('trip.arriveIn', { time: arrive, count: left });

  return (
    <GlassSurface className="flex-1 flex-row items-center rounded-card p-3" style={{ gap: 12 }}>
      <View className="h-11 w-11 items-center justify-center">
        {step.kind === 'board' || step.kind === 'ride' ? (
          <LineBadge leg={step.leg} />
        ) : step.kind === 'walk' ? (
          <PersonSimpleWalkIcon size={26} weight="bold" color={colors.text} />
        ) : (
          <CheckCircleIcon size={30} weight="fill" color={colors.primaryText} />
        )}
      </View>
      <View className="flex-1" accessible accessibilityLiveRegion="polite">
        <Text weight="extrabold" numberOfLines={2} className="text-[17px]">
          {title}
        </Text>
        <Text weight="semibold" className="text-[13px] text-text-muted">
          {detail}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('trip.end')}
        onPress={onEnd}
        hitSlop={6}
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: glassControl }}
      >
        <XIcon size={18} color={colors.text} />
      </Pressable>
    </GlassSurface>
  );
}
