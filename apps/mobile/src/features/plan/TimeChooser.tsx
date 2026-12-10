import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';

import { formatClock } from './journeys';
import type { TravelTime } from './trip-store';
import { intlLocale } from '@/core/locale';

const step = 15 * 60_000;

/** The next quarter hour from now. */
export function nextQuarter(now: Date): Date {
  return new Date(Math.ceil(now.getTime() / step) * step);
}

/**
 * "Leave now / Leave at / Arrive by" (screen 9). Times move in quarter hours,
 * from now to a week ahead.
 */
export function TimeChooser({
  value,
  now,
  onDone,
}: {
  value: TravelTime;
  now: Date;
  onDone: (when: TravelTime) => void;
}) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<TravelTime['mode']>(value.mode);
  const [at, setAt] = useState(value.mode === 'now' ? nextQuarter(now) : value.at);
  const earliest = nextQuarter(new Date(now.getTime() - step));
  const latest = now.getTime() + 7 * 24 * 60 * 60_000;
  const move = (ms: number) =>
    setAt((d) => new Date(Math.min(latest, Math.max(earliest.getTime(), d.getTime() + ms))));

  const day = new Intl.DateTimeFormat(intlLocale(i18n.language), {
    timeZone: 'Europe/Sofia',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(at);

  return (
    <View style={{ gap: 16 }}>
      <View className="flex-row rounded-full bg-field p-1">
        {(['now', 'depart', 'arrive'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="radio"
            accessibilityState={{ selected: mode === m }}
            onPress={() => setMode(m)}
            className={`h-10 flex-1 items-center justify-center rounded-full ${
              mode === m ? 'bg-surface' : ''
            }`}
          >
            <Text weight={mode === m ? 'extrabold' : 'semibold'} className="text-[14px]">
              {t(`plan.when.${m}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode !== 'now' ? (
        <View style={{ gap: 10 }}>
          <Stepper
            label={day}
            onLess={() => move(-24 * 60 * 60_000)}
            onMore={() => move(24 * 60 * 60_000)}
            lessLabel={t('plan.dayEarlier')}
            moreLabel={t('plan.dayLater')}
          />
          <Stepper
            label={formatClock(at.toISOString(), i18n.language)}
            onLess={() => move(-step)}
            onMore={() => move(step)}
            lessLabel={t('plan.timeEarlier')}
            moreLabel={t('plan.timeLater')}
          />
        </View>
      ) : null}

      <Button
        label={t('plan.showRoutes')}
        onPress={() => onDone(mode === 'now' ? { mode } : { mode, at })}
      />
    </View>
  );
}

function Stepper({
  label,
  onLess,
  onMore,
  lessLabel,
  moreLabel,
}: {
  label: string;
  onLess: () => void;
  onMore: () => void;
  lessLabel: string;
  moreLabel: string;
}) {
  const round = 'h-11 w-11 items-center justify-center rounded-full bg-field active:opacity-70';
  return (
    <View className="flex-row items-center" style={{ gap: 12 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lessLabel}
        onPress={onLess}
        className={round}
      >
        <Text weight="black" className="text-xl">
          −
        </Text>
      </Pressable>
      <Text
        weight="extrabold"
        accessibilityLiveRegion="polite"
        className="flex-1 text-center text-lg"
      >
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={moreLabel}
        onPress={onMore}
        className={round}
      >
        <Text weight="black" className="text-xl">
          +
        </Text>
      </Pressable>
    </View>
  );
}
