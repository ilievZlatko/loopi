import { Camera, type CameraRef, Map, Marker } from '@maplibre/maplibre-react-native';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { asPlace } from '@/features/places/kinds';
import { SavedPlaceChips } from '@/features/places/SavedPlaceChips';
import { journeyBounds } from '@/features/plan/journeys';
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
import { TripLines } from '@/features/plan/TripLines';
import { legPaths } from '@/features/plan/trip-progress';
import { useRiderLocation } from '@/features/plan/useRiderLocation';
import { StopSheet } from '@/features/schedule/StopSheet';
import { TAB_BAR_HEIGHT, tabBarGap } from '@/features/shell/TabBar';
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
 * Tapping a stop opens its sheet (screen 15).
 */
export default function PlanScreen() {
  const { t, i18n } = useTranslation();
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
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
  // The route sheet and the stop's sheet take the bottom of the screen, so the ticket pill steps aside.
  useHidePill(planning || stop !== undefined);
  const pillShown = usePillShown();

  // Move to the rider once, when their location first comes in.
  const centred = useRef(false);
  useEffect(() => {
    if (!position || centred.current || planning) return;
    centred.current = true;
    camera.current?.easeTo({ center: position, zoom: STREET_ZOOM, duration: 600 });
  }, [position, planning]);

  const tabSpace = tabBarGap(insets.bottom) + TAB_BAR_HEIGHT + 8;
  const aboveTabBar = tabSpace + 8 + (pillShown ? PILL_HEIGHT + 8 : 0);
  const top = insets.top + 8;
  const sheetFull = height - top - SUMMARY_HEIGHT - 16 - tabSpace;
  const sheetHalf = Math.round(height * 0.44);

  // Fit the selected route between the top card and the half-open sheet.
  const selected = open ?? 0;
  const shown = journeys[selected];
  useEffect(() => {
    const bounds = shown && journeyBounds(shown);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: {
        top: top + SUMMARY_HEIGHT + 24,
        bottom: tabSpace + sheetHalf + 24,
        left: 40,
        right: 40,
      },
      duration: 500,
    });
  }, [shown, top, tabSpace, sheetHalf]);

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
      padding: { top: top + 24, bottom: tabSpace + 300, left: 40, right: 40 },
      duration: 500,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrival]);

  // Show the whole trip between its card and the ticket pill when it starts.
  useEffect(() => {
    const bounds = travelling && journeyBounds(travelling.journey);
    if (!bounds) return;
    camera.current?.fitBounds(bounds, {
      padding: { top: top + TRIP_CARD_HEIGHT + 24, bottom: aboveTabBar + 56, left: 40, right: 40 },
      duration: 500,
    });
    // Only when the trip changes, not as the pill comes and goes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [travelling]);

  function selectStop(id: string) {
    setStopId(id);
    const tapped = stops.data?.find((s) => s.id === id);
    if (!tapped) return;
    // Bring the stop into the strip above the sheet.
    camera.current?.easeTo({
      center: [tapped.lon, tapped.lat],
      padding: { top: top + 120, bottom: tabSpace + Math.round(height * 0.5), left: 0, right: 0 },
      duration: 400,
    });
  }

  function locate() {
    if (position) camera.current?.easeTo({ center: position, zoom: STREET_ZOOM, duration: 400 });
    else void askAgain();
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
          bottom: (planning ? tabSpace + sheetHalf : aboveTabBar) - 8,
          left: 12,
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
        className="absolute inset-x-0 top-0 flex-row px-4"
        style={{ paddingTop: top }}
      >
        {progress ? (
          <TripCard
            journey={progress.journey}
            toLabel={progress.toLabel}
            now={progress.now}
            next={progress.next}
            located={progress.located}
            onEnd={endTrip}
          />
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
        <RouteSheet
          fullHeight={sheetFull}
          halfHeight={sheetHalf}
          smallHeight={SHEET_SMALL}
          bottom={tabSpace}
          expanded={open !== undefined}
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
      ) : arrival && !travelling ? (
        <ArrivalSheet arrival={arrival} bottom={tabSpace} />
      ) : stop ? (
        <View pointerEvents="box-none" className="absolute inset-x-4" style={{ bottom: tabSpace }}>
          <StopSheet stop={stop} onClose={() => setStopId(undefined)} />
        </View>
      ) : (
        <>
          {travelling ? (
            <View
              pointerEvents="box-none"
              className="absolute left-4"
              style={{ bottom: aboveTabBar + 4 }}
            >
              <SimControls />
            </View>
          ) : null}
          <View
            pointerEvents="box-none"
            className="absolute right-4"
            style={{ bottom: aboveTabBar }}
          >
            <LocateButton onPress={locate} active={position !== undefined} />
          </View>
        </>
      )}
    </View>
  );
}
