import { router } from 'expo-router';
import { CaretRightIcon, MapTrifoldIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/design/components/Button';
import { Segmented } from '@/design/components/Segmented';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { LineNumberBadge } from '@/features/plan/LineBadge';
import { lineColor } from '@/features/plan/line-colors';
import { useNow } from '@/features/wallet/useWallet';
import { useTabBottomSpace } from '@/features/wallet/pill';

import { FavouriteStar } from './FavouriteStar';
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
import {
  hourRows,
  type LineDetail,
  type LineDirection,
  nextDays,
  nextDeparture,
  todayIn,
} from './timetable';

/** How many day chips: today and the six after it. */
const DAYS = 7;

/**
 * A line's schedule (screen 14): direction switch, day chips and the stops
 * as a timeline. Tapping a stop opens its departures for the day in place.
 */
export function LineSchedule({ id }: { id: string }) {
  const { t } = useTranslation();
  const bottomSpace = useTabBottomSpace();
  const now = new Date(useNow(30_000));
  const today = todayIn(now);
  const days = nextDays(new Date(`${today}T12:00:00Z`), DAYS);
  const [date, setDate] = useState(days[0]!);
  const [directionId, setDirectionId] = useState(0);
  const [open, setOpen] = useState<string | undefined>();
  const line = useLine(id, date);
  const detail = line.data;
  const direction = detail?.directions.find((d) => d.id === directionId) ?? detail?.directions[0];

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView contentContainerStyle={{ paddingBottom: bottomSpace }}>
        <View className="flex-row items-center px-4 pt-2" style={{ gap: 12 }}>
          <BackButton />
          {detail ? <Title detail={detail} direction={direction} /> : <View className="flex-1" />}
          {detail ? (
            <FavouriteStar
              kind="lines"
              id={detail.line.id}
              name={t('schedule.lineName', { line: detail.line.name })}
            />
          ) : null}
        </View>

        {line.isPending ? (
          <View className="px-4 pt-6">
            <Skeleton rows={5} height={48} />
          </View>
        ) : line.isError && !detail ? (
          <View className="px-4 pt-6">
            <LoadError error={line.error} onRetry={() => void line.refetch()} />
          </View>
        ) : detail && direction ? (
          <>
            <View className="px-4 pt-3">
              <SavedCopyNote query={line} />
            </View>
            {detail.directions.length > 1 ? (
              <View className="px-4 pt-4">
                <Segmented
                  options={detail.directions.map((d) => ({
                    key: String(d.id),
                    label: t('schedule.toward', { place: d.to }),
                  }))}
                  value={String(direction.id)}
                  onChange={(key) => {
                    setDirectionId(Number(key));
                    setOpen(undefined);
                  }}
                />
              </View>
            ) : null}
            <View className="pt-3">
              <DayChips days={days} value={date} onChange={setDate} />
            </View>
            <View className="px-4 pt-5">
              <View className="mb-3 flex-row items-center justify-between" style={{ gap: 12 }}>
                <Text weight="black" accessibilityRole="header" className="text-xl">
                  {t('schedule.stops')}
                </Text>
                <Button
                  label={t('schedule.showOnMap')}
                  accessibilityLabel={t('schedule.showOnMapLabel', {
                    line: detail.line.name,
                    place: direction.to,
                  })}
                  variant="quiet"
                  size="small"
                  icon={MapTrifoldIcon}
                  onPress={() =>
                    router.navigate({
                      pathname: '/',
                      params: { line: id, direction: String(direction.id) },
                    })
                  }
                />
              </View>
              {!detail.in_timetable || direction.trips === 0 ? (
                <View className="mb-4">
                  <NoService outside={!detail.in_timetable} />
                </View>
              ) : null}
              <Timeline
                detail={detail}
                direction={direction}
                date={date}
                today={date === days[0]}
                now={now}
                open={open}
                onToggle={(stopId) => setOpen(open === stopId ? undefined : stopId)}
              />
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Title({ detail, direction }: { detail: LineDetail; direction?: LineDirection }) {
  const { t } = useTranslation();
  const { line } = detail;
  const mode = t(line.mode === 'trolleybus' ? 'schedule.trolleybus' : 'schedule.bus');
  const every = direction?.every_minutes;
  return (
    <View className="flex-1 flex-row items-center" style={{ gap: 10 }}>
      <LineNumberBadge name={line.name} color={line.color} mode={line.mode} size="lg" />
      <View className="flex-1">
        <Text
          weight="extrabold"
          accessibilityRole="header"
          className="text-[17px]"
          numberOfLines={2}
        >
          {line.from} – {line.to}
        </Text>
        <Text className="text-[13px] text-text-muted">
          {every ? `${mode} · ${t('schedule.every', { count: every })}` : mode}
        </Text>
      </View>
    </View>
  );
}

function Timeline({
  detail,
  direction,
  date,
  today,
  now,
  open,
  onToggle,
}: {
  detail: LineDetail;
  direction: LineDirection;
  date: string;
  today: boolean;
  now: Date;
  open?: string;
  onToggle: (stopId: string) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rail = lineColor(detail.line.color).color;
  const stops = direction.stops;
  return (
    <View>
      {stops.map((stop, i) => {
        const first = i === 0;
        const last = i === stops.length - 1;
        const expanded = open === stop.id;
        return (
          <View key={`${stop.id}-${i}`} className="flex-row" style={{ gap: 12 }}>
            {/* The rail in the line's colour, with a dot for the stop. */}
            <View className="w-4 items-center">
              <View
                style={{ width: 4, height: 14, backgroundColor: first ? 'transparent' : rail }}
              />
              <View
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: 7,
                  borderWidth: 3,
                  borderColor: rail,
                  backgroundColor: first ? rail : colors.bg,
                }}
              />
              <View style={{ width: 4, flex: 1, backgroundColor: last ? 'transparent' : rail }} />
            </View>
            <View className="flex-1 pb-2">
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityHint={t('schedule.stopHint')}
                onPress={() => onToggle(stop.id)}
                className="min-h-[42px] flex-row items-center active:opacity-70"
                style={{ gap: 8 }}
              >
                <Text
                  weight={first || expanded ? 'extrabold' : 'semibold'}
                  className="flex-1 text-[16px]"
                >
                  {stop.name}
                </Text>
                {stop.minutes !== null ? (
                  <Text className="text-[13px] text-text-muted">
                    {t('schedule.minutes', { count: stop.minutes })}
                  </Text>
                ) : null}
              </Pressable>
              {expanded && !last && detail.in_timetable ? (
                <StopTimes
                  stopId={stop.id}
                  lineId={detail.line.id}
                  direction={direction.id}
                  date={date}
                  today={today}
                  now={now}
                />
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

/** How many hours of times show in place before "Whole day". */
const HOURS_SHOWN = 3;

/** A stop's departures on the line that day, opened under it in the timeline. */
function StopTimes({
  stopId,
  lineId,
  direction,
  date,
  today,
  now,
}: {
  stopId: string;
  lineId: string;
  direction: number;
  date: string;
  today: boolean;
  now: Date;
}) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const departures = useStopDepartures(stopId, date, { line: lineId, direction });
  const list = departures.data?.departures ?? [];
  const rows = hourRows(list, today ? now : undefined);
  // From the next departure's hour on today; from the first on other days.
  const next = today ? nextDeparture(list, now) : undefined;
  const start = Math.max(
    0,
    rows.findIndex((r) => r.times.some((x) => x.next)),
  );
  const shown = today && !next ? [] : rows.slice(start, start + HOURS_SHOWN);

  return (
    <View className="mb-2 mt-1 rounded-card bg-surface p-4" style={[shadow, { gap: 10 }]}>
      {departures.isPending ? (
        <View className="h-24 rounded-tile bg-field opacity-60" />
      ) : departures.isError && !departures.data ? (
        <LoadError error={departures.error} onRetry={() => void departures.refetch()} />
      ) : list.length === 0 ? (
        <Text className="text-[14px] text-text-muted">{t('schedule.noDepartures')}</Text>
      ) : (
        <>
          {next ? <NextAt time={next.time} now={now} /> : null}
          {today && !next ? (
            <Text className="text-[14px] text-text-muted">{t('schedule.noMoreToday')}</Text>
          ) : null}
          {shown.map((row) => (
            <HourTimes key={`${row.hour}-${row.times[0]!.time}`} row={row} />
          ))}
          <Pressable
            accessibilityRole="link"
            onPress={() =>
              router.push({
                pathname: '/schedule/stop/[id]',
                params: { id: stopId, line: lineId, direction: String(direction), date },
              })
            }
            className="flex-row items-center self-start py-1 active:opacity-70"
            style={{ gap: 4 }}
          >
            <Text weight="extrabold" className="text-[15px] text-primary-text">
              {t('schedule.wholeDay')}
            </Text>
            <CaretRightIcon size={14} color={colors.primaryText} />
          </Pressable>
        </>
      )}
    </View>
  );
}
