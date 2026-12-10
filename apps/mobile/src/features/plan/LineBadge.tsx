import type { Leg } from '@loopi/api-client';
import { PersonSimpleWalkIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { BusLogo } from '@/design/components/BusLogo';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { badgeName, minutes, rides } from './journeys';
import { lineColor } from './line-colors';
import type { Journey } from '@loopi/api-client';

/** A ride's line: the Loopi bus and the number in ink on a soft tint of the line's colour. */
export function LineBadge({ leg, size = 'md' }: { leg: Leg; size?: 'sm' | 'md' }) {
  if (!leg.line) return null;
  return (
    <LineNumberBadge
      name={leg.line.name}
      color={leg.line.color}
      mode={leg.mode === 'trolleybus' ? 'trolleybus' : 'bus'}
      size={size}
    />
  );
}

/** A line's badge from its number, colour and mode: on route cards, schedules and stops. */
export function LineNumberBadge({
  name,
  color,
  mode,
  size = 'md',
  fill = false,
}: {
  name: string;
  color: string | undefined;
  mode: 'bus' | 'trolleybus';
  size?: 'sm' | 'md' | 'lg';
  /** Fill the width it is given, contents centred, so a column of badges lines up. */
  fill?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { soft } = lineColor(color);
  const box = { sm: 'h-6 px-2', md: 'h-7 px-2.5', lg: 'h-10 px-3' }[size];
  const text = { sm: 'text-[12px]', md: 'text-[13px]', lg: 'text-[17px]' }[size];
  return (
    <View
      accessible
      accessibilityLabel={t(mode === 'trolleybus' ? 'plan.trolleybusLine' : 'plan.busLine', {
        line: name,
      })}
      className={`flex-row items-center rounded-full ${box} ${fill ? 'justify-center' : ''}`}
      style={{ backgroundColor: soft, gap: 4 }}
    >
      <BusLogo size={{ sm: 15, md: 17, lg: 21 }[size]} color={colors.ink} />
      <Text weight="black" className={`text-ink ${text}`} numberOfLines={1}>
        {badgeName(name)}
      </Text>
    </View>
  );
}

/**
 * The trip bar on a route card: walking minutes, then each ride as its line
 * badge, joined by dots.
 */
export function TripBar({ journey }: { journey: Journey }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const items = journey.legs.filter(
    // Short walks between rides still count; a walk under a minute at the ends doesn't.
    (leg) => leg.mode !== 'walk' || leg.duration_seconds >= 60 || rides(journey).length === 0,
  );
  return (
    <View className="flex-row flex-wrap items-center" style={{ gap: 6 }}>
      {items.map((leg, i) => (
        <View key={i} className="flex-row items-center" style={{ gap: 6 }}>
          {i > 0 ? <View className="h-1 w-1 rounded-full bg-text-muted" /> : null}
          {leg.mode === 'walk' ? (
            <View
              accessible
              accessibilityLabel={t('plan.walkMinutes', { count: minutes(leg.duration_seconds) })}
              className="flex-row items-center"
              style={{ gap: 2 }}
            >
              <PersonSimpleWalkIcon size={16} color={colors.textMuted} />
              <Text weight="bold" className="text-[13px] text-text-muted">
                {minutes(leg.duration_seconds)}
              </Text>
            </View>
          ) : (
            <LineBadge leg={leg} size="sm" />
          )}
        </View>
      ))}
    </View>
  );
}
