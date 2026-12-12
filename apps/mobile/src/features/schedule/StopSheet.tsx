import { router } from 'expo-router';
import {
  ArrowRightIcon,
  CalendarBlankIcon,
  MapPinIcon,
  PathIcon,
  XIcon,
} from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { GlassSurface } from '@/design/components/GlassSurface';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';
import { LineNumberBadge } from '@/features/plan/LineBadge';
import type { Stop } from '@/features/plan/stops';
import { useRiderPosition, useTrip } from '@/features/plan/trip-store';
import { useNow } from '@/features/wallet/useWallet';

import { LoadError } from './parts';
import { useStopDepartures } from './queries';
import { type Departure, minutesUntil, nextDays, todayIn, walkTo } from './timetable';

/** How many departures the sheet lists. */
const SHOWN = 4;

/**
 * A stop's sheet over the map (screen 15): its lines, "Route from here",
 * its timetable and the next departures. With none left today it lists
 * tomorrow's first.
 */
export function StopSheet({ stop, onClose }: { stop: Stop; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const now = new Date(useNow(30_000));
  const [today, tomorrow] = nextDays(new Date(`${todayIn(now)}T12:00:00Z`), 2) as [string, string];
  const position = useRiderPosition((s) => s.position);
  const setEndpoint = useTrip((s) => s.setEndpoint);

  const todays = useStopDepartures(stop.id, today);
  const upcoming = (todays.data?.departures ?? []).filter(
    (d) => Date.parse(d.time) >= now.getTime() - 59_000,
  );
  const needTomorrow = todays.isSuccess && upcoming.length === 0;
  const tomorrows = useStopDepartures(needTomorrow ? stop.id : undefined, tomorrow);
  const list = needTomorrow ? (tomorrows.data?.departures ?? []) : upcoming;
  const lines = todays.data?.lines ?? [];
  const walk = position ? walkTo(position, stop) : undefined;
  const first = list[0];

  const routeFromHere = () => {
    setEndpoint('from', {
      kind: 'place',
      place: { id: `stop:${stop.id}`, name: stop.name, address: '', lat: stop.lat, lon: stop.lon },
    });
    onClose();
    router.push({ pathname: '/place-search', params: { field: 'to' } });
  };
  const openTimetable = (d: Departure) =>
    router.push(
      {
        pathname: '/schedule/stop/[id]',
        params: {
          id: stop.id,
          line: d.line_id,
          direction: String(d.direction),
          date: needTomorrow ? tomorrow : today,
        },
      },
      // Another tab: load the line picker under it (see the Schedule layout).
      { withAnchor: true },
    );

  return (
    <GlassSurface className="rounded-sheet p-4" style={{ gap: 14 }}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View className="h-12 w-12 items-center justify-center rounded-[12px] bg-primary-soft">
          <MapPinIcon size={24} weight="fill" color={colors.primaryText} />
        </View>
        <View className="flex-1">
          <Text
            weight="extrabold"
            accessibilityRole="header"
            className="text-[22px]"
            numberOfLines={1}
          >
            {stop.name}
          </Text>
          <Text className="text-[13px] text-text-muted">
            {walk
              ? t('schedule.stopAway', { meters: walk.meters, count: walk.minutes })
              : t('schedule.stop')}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          hitSlop={8}
          className="h-10 w-10 items-center justify-center rounded-full bg-field active:opacity-70"
        >
          <XIcon size={18} color={colors.text} />
        </Pressable>
      </View>

      {lines.length ? (
        <View className="flex-row flex-wrap items-center" style={{ gap: 6 }}>
          <Text className="mr-1 text-[12px] text-text-muted">{t('schedule.lines')}</Text>
          {lines.map((l) => (
            <LineNumberBadge key={l.id} name={l.name} color={l.color} mode={l.mode} size="sm" />
          ))}
        </View>
      ) : null}

      <View className="flex-row" style={{ gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          onPress={routeFromHere}
          className="h-12 flex-1 flex-row items-center justify-center rounded-full bg-cta active:opacity-80"
          style={{ gap: 6 }}
        >
          <PathIcon size={18} color={colors.onCta} />
          <Text weight="extrabold" className="text-[15px] text-on-cta">
            {t('schedule.routeFromHere')}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={!first}
          onPress={() => first && openTimetable(first)}
          className={`h-12 flex-1 flex-row items-center justify-center rounded-full bg-field active:opacity-80 ${
            first ? '' : 'opacity-50'
          }`}
          style={{ gap: 6 }}
        >
          <CalendarBlankIcon size={18} color={colors.text} />
          <Text weight="extrabold" className="text-[15px]">
            {t('schedule.timetable')}
          </Text>
        </Pressable>
      </View>

      <View>
        <View className="mb-2 flex-row items-baseline justify-between">
          <Text weight="extrabold" className="text-[17px]">
            {needTomorrow ? t('schedule.tomorrowFirst') : t('schedule.nextDepartures')}
          </Text>
          <Text className="text-[12px] text-text-muted">{t('schedule.scheduledTimes')}</Text>
        </View>
        {todays.isPending || (needTomorrow && tomorrows.isPending) ? (
          <View className="h-40 rounded-card bg-surface opacity-60" />
        ) : todays.isError ? (
          <LoadError error={todays.error} onRetry={() => void todays.refetch()} />
        ) : list.length === 0 ? (
          <Text className="py-3 text-[14px] text-text-muted">{t('schedule.noDepartures')}</Text>
        ) : (
          <View className="overflow-hidden rounded-card bg-surface">
            {list.slice(0, SHOWN).map((d, i) => (
              <DepartureRow
                key={`${d.line_id}-${d.time}-${i}`}
                departure={d}
                soonest={i === 0 && !needTomorrow}
                showMinutes={!needTomorrow}
                now={now}
                divider={i > 0}
                onPress={() => openTimetable(d)}
              />
            ))}
          </View>
        )}
      </View>
    </GlassSurface>
  );
}

function DepartureRow({
  departure: d,
  soonest,
  showMinutes,
  now,
  divider,
  onPress,
}: {
  departure: Departure;
  soonest: boolean;
  showMinutes: boolean;
  now: Date;
  divider: boolean;
  onPress: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const clock = formatClock(d.time, i18n.language);
  const minutes = minutesUntil(d.time, now);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('schedule.departureRow', {
        line: d.line,
        to: d.to,
        time: clock,
      })}
      onPress={onPress}
      className={`flex-row items-center px-3 py-2.5 active:opacity-70 ${divider ? 'border-t border-line' : ''}`}
      style={{ gap: 10 }}
    >
      <View className="w-[78px]">
        <LineNumberBadge name={d.line} color={d.color} mode={d.mode} fill />
      </View>
      <ArrowRightIcon size={14} color={colors.text} />
      <Text weight="semibold" className="flex-1 text-[15px]" numberOfLines={1}>
        {d.to}
      </Text>
      <View className="items-end">
        {showMinutes ? (
          <Text weight="extrabold" className={`text-[16px] ${soonest ? 'text-primary-text' : ''}`}>
            {minutes === 0 ? t('schedule.now') : t('schedule.minutes', { count: minutes })}
          </Text>
        ) : null}
        <Text className={showMinutes ? 'text-[12px] text-text-muted' : 'text-[16px]'}>{clock}</Text>
      </View>
    </Pressable>
  );
}
