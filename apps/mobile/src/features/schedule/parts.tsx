import { router } from 'expo-router';
import {
  ArrowLeftIcon,
  CalendarDotsIcon,
  CalendarXIcon,
  ClockIcon,
  CloudSlashIcon,
} from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { IconButton } from '@/design/components/IconButton';
import { ErrorState } from '@/design/components/ErrorState';
import { Skeleton as SkeletonBlocks } from '@/design/components/Skeleton';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';

import { DatePicker } from './DatePicker';
import {
  dayParts,
  hourLabel,
  type HourRow,
  minutesUntil,
  savedAtLabel,
  twoDigits,
} from './timetable';

/** The round back button at the top of a schedule screen. */
export function BackButton() {
  const { t } = useTranslation();
  const { shadow } = useTheme();
  return (
    <IconButton
      icon={ArrowLeftIcon}
      label={t('common.back')}
      onPress={() => router.back()}
      tone="surface"
      style={shadow}
    />
  );
}

/**
 * Today and the next days as calendar tiles: the weekday small above the
 * date. Today says "Today" for its weekday; the chosen day is lavender with
 * bolder ink. A day picked from the calendar further on gets its own tile,
 * and the calendar button (any day from today) comes last.
 */
export function DayChips({
  days,
  value,
  onChange,
}: {
  days: string[];
  value: string;
  onChange: (date: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, paperShadow } = useTheme();
  const [calendar, setCalendar] = useState(false);
  const shown = days.includes(value) ? days : [...days, value];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerClassName="px-4"
      contentContainerStyle={{ gap: 8 }}
    >
      {shown.map((day, i) => {
        const selected = day === value;
        const { weekday, day: number } = dayParts(day, i18n.language);
        const top = i === 0 ? t('schedule.today') : weekday;
        return (
          <Pressable
            key={day}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={i === 0 ? `${top}, ${weekday} ${number}` : `${weekday} ${number}`}
            onPress={() => onChange(day)}
            className={`h-[64px] min-w-[54px] items-center justify-center rounded-field px-2 active:opacity-80 ${
              selected ? 'bg-primary' : 'bg-surface'
            }`}
            style={paperShadow}
          >
            <Text
              weight="semibold"
              className={`text-[12px] ${selected ? 'text-ink' : 'text-text-muted'}`}
            >
              {top}
            </Text>
            <Text weight="extrabold" className={`mt-0.5 text-[20px] ${selected ? 'text-ink' : ''}`}>
              {number}
            </Text>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('schedule.pickDate')}
        onPress={() => setCalendar(true)}
        className="h-[64px] w-[54px] items-center justify-center rounded-field bg-surface active:opacity-80"
        style={paperShadow}
      >
        <CalendarDotsIcon size={22} color={colors.text} />
      </Pressable>
      <DatePicker
        visible={calendar}
        value={value}
        today={days[0]!}
        onPick={onChange}
        onClose={() => setCalendar(false)}
      />
    </ScrollView>
  );
}

/** "Next at 8:42 · in 3 min", in the accent colour with a clock. */
export function NextAt({ time, now }: { time: string; now: Date }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const minutes = minutesUntil(time, now);
  return (
    <View className="flex-row items-center" style={{ gap: 6 }}>
      <ClockIcon size={18} color={colors.primaryText} />
      <Text weight="extrabold" className="text-[15px] text-primary-text">
        {minutes === 0
          ? t('schedule.nextNow', { time: formatClock(time, i18n.language) })
          : t('schedule.nextAt', { time: formatClock(time, i18n.language), count: minutes })}
      </Text>
    </View>
  );
}

/** One hour's departures: "8 :" and its minutes as chips, past ones faded, the next one lavender with an ink ring (so it shows without colour). */
export function HourTimes({ row, wide = false }: { row: HourRow; wide?: boolean }) {
  const { i18n } = useTranslation();
  const label = hourLabel(row.hour, i18n.language);
  return (
    <View className="flex-row items-center" style={{ gap: wide ? 12 : 8 }}>
      {/* "8 : 02 12 …": the colon sits halfway between the hour and its minutes, so the row reads as times. */}
      <View
        className={`${label.period ? 'w-[60px]' : 'w-7'} flex-row items-baseline justify-end`}
        style={{ gap: 3 }}
      >
        <Text
          weight="semibold"
          className={`text-[17px] ${row.times.every((x) => x.past) ? 'text-text-muted' : ''}`}
        >
          {label.hour}
        </Text>
        {label.period ? (
          <Text weight="semibold" className="text-[11px] uppercase text-text-muted">
            {label.period}
          </Text>
        ) : null}
      </View>
      <Text weight="semibold" className="text-[17px] text-text-muted">
        :
      </Text>
      <View className="flex-1 flex-row flex-wrap" style={{ gap: 6 }}>
        {row.times.map((x) => (
          <View
            key={x.time}
            accessible
            accessibilityLabel={formatClock(x.time, i18n.language)}
            className={`h-8 min-w-[42px] items-center justify-center rounded-tile px-2 ${
              x.next ? 'border-2 border-ink bg-primary' : 'border-2 border-transparent bg-field'
            } ${x.past ? 'opacity-40' : ''}`}
          >
            <Text
              weight="bold"
              className={`text-[14px] ${x.next ? 'text-ink' : x.past ? 'text-text-muted' : ''}`}
            >
              {twoDigits(x.minute)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Nothing runs: outside the timetable, or no trips that day. */
export function NoService({ outside }: { outside: boolean }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="items-center rounded-card bg-surface p-6">
      <CalendarXIcon size={32} weight="duotone" color={colors.primaryText} />
      <Text weight="extrabold" className="mt-3 text-center text-base">
        {outside ? t('schedule.outsideTitle') : t('schedule.noServiceTitle')}
      </Text>
      <Text className="mt-1 text-center text-[14px] text-text-muted">
        {outside ? t('schedule.outsideBody') : t('schedule.noServiceBody')}
      </Text>
    </View>
  );
}

/** A failed timetable load: offline or the timetable down, with Try again. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation();
  return (
    <ErrorState
      error={error}
      onRetry={onRetry}
      title={t('schedule.errorTitle')}
      body={t('schedule.errorBody')}
      offlineBody={t('schedule.offlineBody')}
    />
  );
}

/**
 * Under a timetable shown from the copy on the phone, because loading a
 * fresh one failed (offline, or the timetable down): when it was saved.
 * The icon and the words say it, not colour.
 */
export function SavedCopyNote({
  query,
}: {
  query: { isError: boolean; data?: unknown; dataUpdatedAt: number };
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  if (!query.isError || query.data === undefined || !query.dataUpdatedAt) return null;
  return (
    <View
      accessible
      accessibilityRole="text"
      className="mb-2 flex-row items-center self-start rounded-full bg-field px-3 py-1.5"
      style={{ gap: 6 }}
    >
      <CloudSlashIcon size={14} weight="bold" color={colors.textMuted} />
      <Text weight="semibold" className="text-[12px] text-text-muted">
        {t('schedule.savedCopy', {
          time: savedAtLabel(query.dataUpdatedAt, new Date(), i18n.language),
        })}
      </Text>
    </View>
  );
}

/** The timetable loading. */
export function Skeleton({ rows, height }: { rows: number; height?: number }) {
  const { t } = useTranslation();
  return <SkeletonBlocks rows={rows} height={height} label={t('schedule.loading')} />;
}
