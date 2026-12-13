import { Camera, type CameraRef, Map, Marker } from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { asPlace } from '@/features/places/kinds';
import { SavedPlaceChips } from '@/features/places/SavedPlaceChips';
import { journeyBounds } from '@/features/plan/journeys';
import { lineBounds } from '@/features/plan/line-map';
import { LineMapCard, LineRoute, LineVehicles } from '@/features/plan/LineOnMap';
import { LocateButton, RiderDot } from '@/features/plan/MapButtons';
import { initialView, STREET_ZOOM } from '@/features/plan/map-view';
import { minimalMapStyle } from '@/features/plan/map-style';
import { PlaceCard, RouteSummary } from '@/features/plan/PlaceCard';
import { RouteLines } from '@/features/plan/RouteLines';
import { SelectedStop, StopMarkers } from '@/features/plan/StopMarkers';
import { useStops } from '@/features/plan/queries';
import { RouteOptionsHeader, RoutePanel, useSortedJourneys } from '@/features/plan/RoutePanel';
import { RouteSheet } from '@/features/plan/RouteSheet';
import { endpointLabel, type Field, useTrip } from '@/features/plan/trip-store';
import { TripCard } from '@/features/plan/TripCard';
import { BoardingCheck } from '@/features/trip/BoardingCheck';
import { OffRouteCard } from '@/features/trip/OffRouteCard';
import { TripLines } from '@/features/plan/TripLines';
import { legPaths } from '@/features/plan/trip-progress';
import { useRiderLocation } from '@/features/plan/useRiderLocation';
import { useLine, useLineVehicles } from '@/features/schedule/queries';
import { StopSheet } from '@/features/schedule/StopSheet';
import { todayIn } from '@/features/schedule/timetable';
import { RAIL_CLEAR, usePanes } from '@/features/shell/panes';
import { useTabBarSpace } from '@/features/shell/TabBar';
import { PILL_HEIGHT, useHidePill, usePillShown } from '@/features/wallet/pill';
import { ArrivalSheet } from '@/features/trip/ArrivalSheet';
import { useLiveTrip } from '@/features/trip/live-trip';
import { SimControls } from '@/features/trip/SimControls';
import { useTripProgress } from '@/features/trip/useTrip';

const SUMMARY_HEIGHT = 52;
/** The sheet at its lowest: the handle and the routes header, or a route's title. */
const SHEET_SMALL = 140;

/** The trip's card is taller than the route summary: room above the fitted route. */
const TRIP_CARD_HEIGHT = 76;

/**
 * Screens 6, 9, 10 and 11: the map with the A and B fields; once B is set, the
 * routes on the map and in a sheet, and one route's details; once its ticket
 * is bought, the trip on the map with the rider's progress and the ticket pill.
 * Tapping a stop opens its sheet (screen 15). A line's "Show on map" (screen
 * 14) draws that line and its stops in place of the others.
 */
export default function PlanScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // The open Duo: the cards and lists in the left column, over the map.
  const panes = usePanes();
  /**
   * On the open Duo the map runs under both halves, the cards floating over the
   * left one; what the map shows (routes, a tapped stop, the rider) centres in
   * the right half, clear of the cards and the tab rail.
   */
  const fold = panes.split ? panes.fold : undefined;
  const focus = useMemo(
    () => (fold === undefined ? undefined : { top: 0, bottom: 0, left: fold, right: RAIL_CLEAR }),
    [fold],
  );
  const camera = useRef<CameraRef>(null);
  const { status, position, askAgain } = useRiderLocation();
  const { from, to, swap, clear, open, setWhen, travelling, endTrip, setEndpoint } = useTrip();
  const [choosingTime, setChoosingTime] = useState(false);
  const { journeys } = useSortedJourneys();

  const hasLocation = status === 'granted' && position !== undefined;
  const fromLabel = endpointLabel(from, hasLocation, t('plan.currentLocation'));
  const toLabel = endpointLabel(to, hasLocation, t('plan.currentLocation'));
  const planning = to !== undefined && travelling === undefined;
  // A tapped stop, while neither routes nor a trip are on the map.
  const [stopId, setStopId] = useState<string>();
  const stops = useStops();
  const stop = !planning && !travelling ? stops.data?.find((s) => s.id === stopId) : undefined;
  // A line from the Schedule's "Show on map", while neither routes nor a trip are on the map.
  const [lineShown, setLineShown] = useState<{ id: string; direction: number }>();
  const showingLine = !planning && !travelling ? lineShown : undefined;
  const line = useLine(showingLine?.id, todayIn(new Date()));
  const lineDetail = showingLine ? line.data : undefined;
  const lineDirection =
    lineDetail?.directions.find((d) => d.id === showingLine?.direction) ??
    lineDetail?.directions[0];
  const vehicles = useLineVehicles(lineDirection && showingLine?.id, lineDirection?.id);
  // Kept from the other direction while the new one loads: show only this way's.
  const running = vehicles.data?.filter((v) => v.direction === lineDirection?.id);
  // The route sheet and the stop's sheet take the bottom of the screen, so the ticket pill steps aside.
  useHidePill(planning || stop !== undefined);
  const pillShown = usePillShown();

  // Move to the rider once, when their location first comes in.
  const centred = useRef(false);
  useEffect(() => {
    if (!position || centred.current || planning) return;
    centred.current = true;
    camera.current?.easeTo({
      center: position,
      zoom: STREET_ZOOM,
      duration: 600,
      ...(focus && { padding: focus }),
    });
  }, [position, planning, focus]);

  const tabSpace = useTabBarSpace();
  // On the open Duo the ticket pill is in the column, not over the map.
  const aboveTabBar = panes.split ? 16 : tabSpace + 8 + (pillShown ? PILL_HEIGHT + 8 : 0);
  const top = (panes.split ? Math.max(insets.top, 16) : insets.top) + 8;
  /** The column clear of the tab rail (the left half on the open Duo); the screen on a phone. */
  const column: ViewStyle = panes.rail
    ? {
        position: 'absolute',
        top: 0,
        bottom: 0,
        left: panes.column.left,
        width: panes.column.width,
      }
    : StyleSheet.absoluteFill;
  /** Room round a fitted route: the map's own pane on the open Duo has nothing over it. */
  const fitPadding = (phone: { top: number; bottom: number }) =>
    panes.split
      ? { top: 48, bottom: 48, left: panes.fold + 48, right: RAIL_CLEAR + 24 }
      : { ...phone, left: 40, right: panes.rail ? RAIL_CLEAR : 40 };
  const sheetFull = height - top - SUMMARY_HEIGHT - 16 - tabSpace;
  const sheetHalf = Math.round(height * 0.44);

  // Fit the selected route between the top card and the half-open sheet.
  const selected = open ?? 0;
  const shown = journeys[selected];
  useEffect(() => {
    const bounds = shown && journeyBounds(shown);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: fitPadding({
        top: top + SUMMARY_HEIGHT + 24,
        bottom: tabSpace + sheetHalf + 24,
      }),
      duration: 500,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, top, tabSpace, sheetHalf, panes.split]);

  // The trip: where the rider is along it, by their position when they're on
  // the route, by the timetable when not (the tracker ends it on arrival).
  const progress = useTripProgress();
  // After arrival: the whole route travelled, under the arrival summary.
  const arrival = useLiveTrip((s) => (planning ? undefined : s.arrival));
  const arrivalPaths = useMemo(() => (arrival ? legPaths(arrival.journey) : []), [arrival]);
  const arrivalEnd = arrivalPaths.reduce((sum, p) => sum + p.length, 0);
  useHidePill(arrival !== undefined && !travelling);
  useEffect(() => {
    const bounds = arrival && journeyBounds(arrival.journey);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: fitPadding({ top: top + 24, bottom: tabSpace + 300 }),
      duration: 500,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrival]);

  // Show the whole trip between its card and the ticket pill when it starts.
  useEffect(() => {
    const bounds = travelling && journeyBounds(travelling.journey);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: fitPadding({ top: top + TRIP_CARD_HEIGHT + 24, bottom: aboveTabBar + 56 }),
      duration: 500,
    });
    // Only when the trip changes, not as the pill comes and goes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelling]);

  // A stop chosen in the Schedule search, or a line's "Show on map".
  const {
    stop: stopParam,
    line: lineParam,
    direction: directionParam,
  } = useLocalSearchParams<{ stop?: string; line?: string; direction?: string }>();
  useEffect(() => {
    if (!lineParam) return;
    showLine(lineParam, Number(directionParam ?? 0));
    router.setParams({ line: undefined, direction: undefined });
  }, [lineParam, directionParam]);

  // Fit the line between its card and the tab bar.
  useEffect(() => {
    const bounds = lineDirection && lineBounds(lineDirection);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: fitPadding({ top: top + SUMMARY_HEIGHT + 32, bottom: aboveTabBar + 32 }),
      duration: 500,
    });
    // Only when the line or its direction changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineDirection]);

  // Select the searched stop once the stops load.
  useEffect(() => {
    if (!stopParam || !stops.data) return;
    showLine(undefined);
    selectStop(stopParam);
    router.setParams({ stop: undefined });
    // selectStop reads the latest layout; run only for a new stop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopParam, stops.data]);

  /** Draws a line's direction in place of the other stops, or the stops again with no line. */
  function showLine(id: string | undefined, direction = 0) {
    setStopId(undefined);
    setLineShown(id === undefined ? undefined : { id, direction });
  }

  function selectStop(id: string) {
    setStopId(id);
    const tapped = stops.data?.find((s) => s.id === id);
    if (!tapped) return;
    // Bring the stop into the strip above the sheet.
    camera.current?.easeTo({
      center: [tapped.lon, tapped.lat],
      padding: focus
        ? focus
        : { top: top + 120, bottom: tabSpace + Math.round(height * 0.5), left: 0, right: 0 },
      duration: 400,
    });
  }

  function locate() {
    if (position) {
      camera.current?.easeTo({
        center: position,
        zoom: STREET_ZOOM,
        duration: 400,
        ...(focus && { padding: focus }),
      });
    } else void askAgain();
  }

  function search(field: Field) {
    router.push({ pathname: '/place-search', params: { field } });
  }

  return (
    <View className="flex-1 bg-bg">
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={minimalMapStyle(i18n.language, scheme)}
        accessibilityLabel={t('plan.map')}
        attribution
        tintColor={colors.primaryText}
        attributionPosition={{
          bottom: panes.split ? 8 : (planning ? tabSpace + sheetHalf : aboveTabBar) - 8,
          left: (panes.split ? panes.fold : 0) + 12,
        }}
        logo={false}
        compass={false}
        touchPitch={false}
        onPress={() => setStopId(undefined)}
      >
        <Camera ref={camera} initialViewState={initialView(position)} />
        {/* The stops step aside while routes show: each route marks its own. */}
        {progress ? (
          <TripLines paths={progress.paths} distance={progress.distance} />
        ) : arrival ? (
          <TripLines paths={arrivalPaths} distance={arrivalEnd} />
        ) : planning ? (
          <RouteLines journeys={journeys} selected={selected} />
        ) : showingLine ? (
          lineDetail && lineDirection ? (
            <>
              <LineRoute detail={lineDetail} direction={lineDirection} onStop={selectStop} />
              <LineVehicles vehicles={running ?? []} />
            </>
          ) : null
        ) : (
          <StopMarkers onPress={selectStop} />
        )}
        {stop ? (
          <Marker id="selected-stop" lngLat={[stop.lon, stop.lat]} anchor="bottom">
            <SelectedStop name={stop.name} />
          </Marker>
        ) : null}
        {position ? (
          <Marker id="rider" lngLat={position} anchor="center">
            <RiderDot />
          </Marker>
        ) : null}
      </Map>

      {/* The A and B fields, or the collapsed route, take the whole top row;
          the account lives in the tab bar. */}
      <View
        pointerEvents="box-none"
        className={
          panes.rail ? 'absolute top-0 flex-row' : 'absolute inset-x-0 top-0 flex-row px-4'
        }
        style={
          panes.rail
            ? { paddingTop: top, left: panes.column.left, width: panes.column.width }
            : { paddingTop: top }
        }
      >
        {progress ? (
          <View pointerEvents="box-none" className="flex-1" style={{ gap: 8 }}>
            <TripCard
              journey={progress.journey}
              toLabel={progress.toLabel}
              now={progress.now}
              next={progress.next}
              located={progress.located}
              onEnd={endTrip}
            />
            {progress.offRoute ? (
              <OffRouteCard meters={progress.offRoute.meters} />
            ) : progress.boarding ? (
              <BoardingCheck question={progress.boarding} />
            ) : null}
          </View>
        ) : planning ? (
          <RouteSummary
            fromLabel={fromLabel ?? t('plan.chooseStart')}
            toLabel={toLabel ?? t('plan.whereTo')}
            onEdit={() => search('to')}
            onSwap={swap}
            onClose={() => {
              setChoosingTime(false);
              clear();
            }}
          />
        ) : showingLine ? (
          <LineMapCard
            detail={lineDetail}
            direction={lineDirection}
            running={running?.length}
            loading={line.isPending}
            error={line.error}
            onRetry={() => void line.refetch()}
            onClose={() => showLine(undefined)}
          />
        ) : (
          <View pointerEvents="box-none" className="flex-1">
            <PlaceCard
              fromLabel={fromLabel}
              fromIsCurrent={from?.kind !== 'place'}
              toLabel={toLabel}
              onField={search}
              onSwap={swap}
            />
            <SavedPlaceChips
              onChoose={(place) => setEndpoint('to', { kind: 'place', place: asPlace(place, t) })}
            />
          </View>
        )}
      </View>

      {planning ? (
        <View pointerEvents="box-none" style={column}>
          <RouteSheet
            fullHeight={sheetFull}
            halfHeight={sheetHalf}
            smallHeight={SHEET_SMALL}
            bottom={tabSpace}
            expanded={open !== undefined}
            docked={panes.split}
            header={<RouteOptionsHeader onTime={() => setChoosingTime((v) => !v)} />}
          >
            <RoutePanel
              choosingTime={choosingTime}
              onTimeChosen={(when) => {
                setWhen(when);
                setChoosingTime(false);
              }}
              fromLabel={fromLabel}
              toLabel={toLabel ?? ''}
              onChooseStart={() => search('from')}
            />
          </RouteSheet>
        </View>
      ) : arrival && !travelling ? (
        <View pointerEvents="box-none" style={column}>
          <ArrivalSheet arrival={arrival} bottom={tabSpace} />
        </View>
      ) : stop ? (
        <View pointerEvents="box-none" style={column}>
          <View
            pointerEvents="box-none"
            className={panes.rail ? 'absolute inset-x-0' : 'absolute inset-x-4'}
            style={{ bottom: tabSpace }}
          >
            <StopSheet stop={stop} onClose={() => setStopId(undefined)} />
          </View>
        </View>
      ) : (
        <>
          {travelling ? (
            <View
              pointerEvents="box-none"
              className="absolute"
              // On the open Duo, above the map's credit button in the right half's corner.
              style={{
                bottom: panes.split ? 48 : aboveTabBar + 4,
                left: (panes.split ? panes.fold : 0) + 16,
              }}
            >
              <SimControls />
            </View>
          ) : null}
          <View
            pointerEvents="box-none"
            className="absolute"
            // With the tab rail in the corner, Locate sits beside it.
            style={{ bottom: aboveTabBar, right: panes.rail ? RAIL_CLEAR : 16 }}
          >
            <LocateButton onPress={locate} active={position !== undefined} />
          </View>
        </>
      )}
    </View>
  );
}
