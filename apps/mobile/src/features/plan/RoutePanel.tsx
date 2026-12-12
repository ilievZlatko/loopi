import type { Journey } from '@loopi/api-client';
import { ClockIcon, MapTrifoldIcon, WarningCircleIcon, WifiSlashIcon } from 'phosphor-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useBuyForJourney } from '@/features/tickets/useBuyForJourney';
import { useRideTicket } from '@/features/tickets/useRideTicket';

import { JourneyCard } from './JourneyCard';
import { JourneyDetails } from './JourneyDetails';
import { easiestOrder, formatClock, journeySorts, sortJourneys } from './journeys';
import { useJourneys } from './queries';
import { useSheetBottomSpace } from './RouteSheet';
import { TimeChooser } from './TimeChooser';
import { type TravelTime, useTrip } from './trip-store';

/** The clock, ticking each minute, for "leave in" notes. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The journeys, sorted as the rider chose, with every page loaded so far. */
export function useSortedJourneys() {
  const query = useJourneys();
  const sort = useTrip((s) => s.sort);
  const missed = useTrip((s) => s.missed);
  const all = query.data?.pages.flatMap((page) => page.journeys) ?? [];
  // After a missed bus, the default order is the easiest way on.
  const journeys =
    missed && sort === 'best' ? easiestOrder(all, missed.at) : sortJourneys(all, sort);
  return { query, journeys };
}

/** The sheet's fixed header on Route options: time and sort chips. */
export function RouteOptionsHeader({ onTime }: { onTime: () => void }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { when, sort, setSort, open, missed } = useTrip();
  if (open !== undefined) return null;
  const whenLabel =
    when.mode === 'now'
      ? t('plan.when.now')
      : `${t(`plan.when.${when.mode}`)} ${formatClock(when.at.toISOString(), i18n.language)}`;

  return (
    <View className="px-4 pb-3" style={{ gap: 12 }}>
      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text weight="black" accessibilityRole="header" numberOfLines={1} className="text-xl">
            {missed ? t('plan.missedTitle', { line: missed.line }) : t('plan.routes')}
          </Text>
          {missed ? (
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {t('plan.missedBody', { stop: missed.stop })}
            </Text>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('plan.changeTime', { when: whenLabel })}
          onPress={onTime}
          className="h-10 flex-row items-center rounded-full bg-field px-3.5"
          style={{ gap: 6 }}
        >
          <ClockIcon size={16} color={colors.text} />
          <Text weight="bold" className="text-[14px]">
            {whenLabel}
          </Text>
        </Pressable>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {journeySorts.map((s) => (
          <Pressable
            key={s}
            accessibilityRole="radio"
            accessibilityState={{ selected: sort === s }}
            onPress={() => setSort(s)}
            className={`h-9 justify-center rounded-full px-3.5 ${
              sort === s ? 'border-2 border-ink bg-primary' : 'border-2 border-transparent bg-field'
            }`}
          >
            <Text
              weight={sort === s ? 'extrabold' : 'semibold'}
              className={`text-[14px] ${sort === s ? 'text-ink' : ''}`}
            >
              {t(`plan.sort.${s}`)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

/**
 * What the route sheet shows: the time chooser, the route list with its
 * loading, empty, error and offline states, or one route's details.
 */
export function RoutePanel({
  choosingTime,
  onTimeChosen,
  fromLabel,
  toLabel,
  onChooseStart,
}: {
  choosingTime: boolean;
  onTimeChosen: (when: TravelTime) => void;
  /** Undefined while A is the rider's location and location is off. */
  fromLabel?: string;
  toLabel: string;
  onChooseStart: () => void;
}) {
  const { t } = useTranslation();
  const now = useNow();
  const { when, open, setOpen, missed } = useTrip();
  const { query, journeys } = useSortedJourneys();
  const bottomSpace = useSheetBottomSpace();
  const ticketFor = useRideTicket();
  const buyForJourney = useBuyForJourney();

  const scroll = (children: React.ReactNode) => (
    <ScrollView
      contentContainerClassName="px-4"
      contentContainerStyle={{ gap: 10, paddingBottom: bottomSpace + 24 }}
    >
      {children}
    </ScrollView>
  );

  if (choosingTime) return scroll(<TimeChooser value={when} now={now} onDone={onTimeChosen} />);

  if (fromLabel === undefined) {
    return scroll(
      <Notice
        icon={MapTrifoldIcon}
        title={t('plan.needStartTitle')}
        body={t('plan.needStartBody')}
        action={{ label: t('plan.chooseStart'), onPress: onChooseStart }}
      />,
    );
  }

  const opened: Journey | undefined = open === undefined ? undefined : journeys[open];
  if (opened) {
    return scroll(
      <JourneyDetails
        journey={opened}
        fromLabel={fromLabel}
        toLabel={toLabel}
        onBack={() => setOpen(undefined)}
        now={now}
      />,
    );
  }

  if (query.isPending && query.fetchStatus !== 'idle') return scroll(<Skeleton />);

  if (query.isError) {
    const code = query.error instanceof ApiException ? query.error.code : 'unknown';
    return scroll(
      <Notice
        icon={code === 'offline' ? WifiSlashIcon : WarningCircleIcon}
        title={t(
          code === 'offline'
            ? 'plan.offlineTitle'
            : code === 'outside_service_area'
              ? 'plan.outsideTitle'
              : 'plan.errorTitle',
        )}
        body={t(
          code === 'offline'
            ? 'plan.offlineBody'
            : code === 'outside_service_area'
              ? 'plan.outsideBody'
              : 'plan.errorBody',
        )}
        action={
          code === 'outside_service_area'
            ? undefined
            : { label: t('common.retry'), onPress: () => void query.refetch() }
        }
      />,
    );
  }

  if (journeys.length === 0) {
    return scroll(
      <Notice icon={MapTrifoldIcon} title={t('plan.noRouteTitle')} body={t('plan.noRouteBody')} />,
    );
  }

  const estimated = query.data?.pages[0]?.timetable_estimated;
  return scroll(
    <>
      {estimated ? (
        <Text weight="semibold" className="rounded-field bg-primary-soft px-3.5 py-2.5 text-[13px]">
          {t('plan.estimated')}
        </Text>
      ) : null}
      {journeys.map((journey, i) => (
        <JourneyCard
          key={`${journey.departure_time}-${i}`}
          journey={journey}
          now={now}
          ticket={ticketFor(journey, now)}
          missed={missed}
          onPress={() => setOpen(i)}
          onBuy={() => {
            const ticket = ticketFor(journey, now);
            if (ticket.kind === 'buy') buyForJourney(journey, toLabel, ticket.product, 1, now);
          }}
        />
      ))}
      {query.hasNextPage ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
          className="h-12 items-center justify-center rounded-full bg-field"
        >
          {query.isFetchingNextPage ? (
            <ActivityIndicator />
          ) : (
            <Text weight="extrabold" className="text-[15px]">
              {t('plan.laterDepartures')}
            </Text>
          )}
        </Pressable>
      ) : null}
    </>,
  );
}

/** Three grey cards while routes load. */
function Skeleton() {
  const { t } = useTranslation();
  return (
    <View
      accessible
      accessibilityLabel={t('plan.loadingRoutes')}
      accessibilityState={{ busy: true }}
      style={{ gap: 10 }}
    >
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          className="h-[104px] rounded-card bg-field"
          style={{ opacity: 1 - i * 0.25 }}
        />
      ))}
    </View>
  );
}

function Notice({
  icon: NoticeIcon,
  title,
  body,
  action,
}: {
  icon: typeof MapTrifoldIcon;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}) {
  const { colors } = useTheme();
  return (
    <View className="items-center px-6 py-6">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
        <NoticeIcon size={32} weight="duotone" color={colors.primaryText} />
      </View>
      <Text weight="black" accessibilityRole="header" className="mt-4 text-center text-lg">
        {title}
      </Text>
      <Text className="mt-1.5 text-center text-[15px] leading-[21px] text-text-muted">{body}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          className="mt-4 h-11 justify-center rounded-full bg-field px-5"
        >
          <Text weight="extrabold" className="text-[15px]">
            {action.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
