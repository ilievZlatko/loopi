import type { Leg } from '@loopi/api-client';
import { BusIcon, PersonSimpleWalkIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { minutes, rides } from './journeys';
import { lineColor } from './line-colors';
import type { Journey } from '@loopi/api-client';

/** A ride's line: a bus icon and the number on the line's colour, as an Apple system colour. */
export function LineBadge({ leg, size = 'md' }: { leg: Leg; size?: 'sm' | 'md' }) {
  const { t } = useTranslation();
  const line = leg.line;
  if (!line) return null;
  const small = size === 'sm';
  const { color, text } = lineColor(line.color);
  return (
    <View
      accessible
      accessibilityLabel={t(leg.mode === 'trolleybus' ? 'plan.trolleybusLine' : 'plan.busLine', {
        line: line.name,
      })}
      className={`flex-row items-center rounded-full ${small ? 'h-6 px-2' : 'h-7 px-2.5'}`}
      style={{ backgroundColor: color, gap: 4 }}
    >
      <BusIcon size={small ? 13 : 15} weight="fill" color={text} />
      <Text
        weight="black"
        className={small ? 'text-[12px]' : 'text-[13px]'}
        style={{ color: text }}
      >
        {line.name}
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
