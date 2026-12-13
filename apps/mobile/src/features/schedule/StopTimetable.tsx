import { type ComponentRef, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';
import { LineNumberBadge } from '@/features/plan/LineBadge';
import { useNow } from '@/features/wallet/useWallet';
import { useTabBottomSpace } from '@/features/wallet/pill';

import {
  BackButton,
  DayChips,
  HourTimes,
  LoadError,
  NextAt,
  NoService,
  SavedCopyNote,
  Skeleton,
} from './parts';
import { useLine, useStopDepartures } from './queries';
import { hourRows, nextDays, nextDeparture, todayIn } from './timetable';

const DAYS = 7;

/**
 * A stop's whole day on one line and direction (screen 14b): the next
 * departure, the first and last bus, and a row per hour. Opens scrolled to
 * the current hour.
 */
export function StopTimetable({
  stopId,
  lineId,
  direction,
  date: initialDate,
}: {
  stopId: string;
  lineId: string;
  direction: number;
  date?: string;
}) {
  const { t, i18n } = useTranslation();
  const { shadow } = useTheme();
  const bottomSpace = useTabBottomSpace();
  const now = new Date(useNow(30_000));
  const todayDate = todayIn(now);
  const days = nextDays(new Date(`${todayDate}T12:00:00Z`), DAYS);
  const [date, setDate] = useState(initialDate && initialDate >= days[0]! ? initialDate : days[0]!);
  const today = date === days[0];
  const departures = useStopDepartures(stopId, date, { line: lineId, direction });
  const line = useLine(lineId, date);
  const data = departures.data;
  const list = data?.departures ?? [];
  const rows = hourRows(list, today ? now : undefined);
  const next = today ? nextDeparture(list, now) : undefined;
  const summary = data?.lines.find((l) => l.id === lineId) ?? line.data?.line;
  const firstLast = list.length
    ? t('schedule.firstLast', {
        first: formatClock(list[0]!.time, i18n.language),
        last: formatClock(list[list.length - 1]!.time, i18n.language),
      })
    : '';
  const towards = line.data?.directions.find((d) => d.id === direction)?.to ?? list[0]?.to;

  // Scroll to the current hour once its row has a place.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const tableTop = useRef(0);
  const scrolled = useRef(false);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <View className="flex-row items-center px-4 pt-2" style={{ gap: 12 }}>
        <BackButton />
        <View className="flex-1">
          <Text
            weight="extrabold"
            accessibilityRole="header"
            className="text-[20px]"
            numberOfLines={1}
          >
            {data?.stop.name ?? ' '}
          </Text>
          {summary ? (
            <View className="mt-0.5 flex-row items-center" style={{ gap: 6 }}>
              <LineNumberBadge
                name={summary.name}
                color={summary.color}
                mode={summary.mode}
                size="sm"
              />
              <Text className="flex-1 text-[13px] text-text-muted" numberOfLines={1}>
                {towards
                  ? `${t('schedule.toward', { place: towards })} · ${t('schedule.stopTimetable')}`
                  : t('schedule.stopTimetable')}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <View className="pt-3">
        <DayChips
          days={days}
          value={date}
          onChange={(d) => {
            scrolled.current = false;
            setDate(d);
          }}
        />
      </View>

      <ScrollView
        ref={scroll}
        contentContainerClassName="px-4 pt-3"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        {departures.isPending ? (
          <Skeleton rows={6} height={48} />
        ) : departures.isError && !data ? (
          <LoadError error={departures.error} onRetry={() => void departures.refetch()} />
        ) : !data?.in_timetable || list.length === 0 ? (
          <NoService outside={!data?.in_timetable} />
        ) : (
          <>
            <SavedCopyNote query={departures} />
            <View
              className="mb-3 flex-row items-center rounded-card bg-primary-soft px-4 py-3"
              style={{ gap: 8 }}
            >
              <View className="flex-1">
                {next ? (
                  <NextAt time={next.time} now={now} />
                ) : today ? (
                  <Text weight="extrabold" className="text-[15px] text-primary-text">
                    {t('schedule.noMoreToday')}
                  </Text>
                ) : (
                  <Text weight="extrabold" className="text-[15px] text-primary-text">
                    {firstLast}
                  </Text>
                )}
              </View>
              {today ? <Text className="text-[12px] text-text-muted">{firstLast}</Text> : null}
            </View>
            <View
              className="overflow-hidden rounded-card bg-surface"
              style={shadow}
              onLayout={(e) => {
                tableTop.current = e.nativeEvent.layout.y;
              }}
            >
              {rows.map((row, i) => (
                <View
                  key={`${row.hour}-${row.times[0]!.time}`}
                  className={`px-4 py-2.5 ${i > 0 ? 'border-t border-line' : ''} ${
                    row.current ? 'bg-primary-soft' : ''
                  }`}
                  onLayout={(e) => {
                    if (scrolled.current || !today) return;
                    const target = row.current || row.times.some((x) => x.next);
                    if (!target) return;
                    scrolled.current = true;
                    // Leave the row above in view, so the past stays in sight.
                    const y = tableTop.current + e.nativeEvent.layout.y - 56;
                    scroll.current?.scrollTo({ y: Math.max(0, y), animated: false });
                  }}
                >
                  <HourTimes row={row} wide />
                </View>
              ))}
            </View>
            <Text className="mt-3 text-center text-[12px] text-text-muted">
              {t('schedule.scheduledNote')}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
