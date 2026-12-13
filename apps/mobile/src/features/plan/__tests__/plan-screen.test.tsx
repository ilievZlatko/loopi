import type { Journeys } from '@loopi/api-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type * as React from 'react';
import type * as ReactNative from 'react-native';

import PlanScreen from '@/app/(tabs)/index';

import { PlaceSearch } from '../PlaceSearch';
import { useRecentPlaces } from '../recent-places';
import { useRiderPosition, useTrip } from '../trip-store';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), setParams: jest.fn() },
  useLocalSearchParams: jest.fn(() => ({})),
  useFocusEffect: (effect: () => void) =>
    jest.requireActual<typeof React>('react').useEffect(effect, [effect]),
}));
// The route draws in place under test: reduce motion on.
jest.mock('react-native-reanimated', () => ({ useReducedMotion: () => true }));
jest.mock('@maplibre/maplibre-react-native', () => {
  const { View } = jest.requireActual<typeof ReactNative>('react-native');
  const Pass = ({ children }: { children?: React.ReactNode }) => <View>{children}</View>;
  return {
    Map: Pass,
    Camera: Pass,
    Marker: Pass,
    GeoJSONSource: Pass,
    Layer: Pass,
    Images: Pass,
  };
});

// The sheet's drag runs on Reanimated, which needs a native runtime; its content is what's tested.
jest.mock('../RouteSheet', () => {
  const { View } = jest.requireActual<typeof ReactNative>('react-native');
  return {
    useSheetBottomSpace: () => 0,
    RouteSheet: ({ header, children }: { header?: React.ReactNode; children: React.ReactNode }) => (
      <View>
        {header}
        {children}
      </View>
    ),
  };
});

const permission = { granted: false, status: 'denied', canAskAgain: true };
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => permission),
  requestForegroundPermissionsAsync: jest.fn(async () => permission),
  watchPositionAsync: jest.fn(async (_options: unknown, callback: (l: unknown) => void) => {
    callback({ coords: { longitude: 27.92, latitude: 43.2 } });
    return { remove: jest.fn() };
  }),
}));

const seaGarden = {
  id: 'W:1',
  name: 'Sea Garden',
  address: 'Primorski, Varna',
  lat: 43.2,
  lon: 27.93,
};

const leg = (mode: 'walk' | 'bus', min: number) => ({
  mode,
  departure_time: '2026-12-08T07:00:00.000Z',
  arrival_time: '2026-12-08T07:10:00.000Z',
  duration_seconds: min * 60,
  distance_meters: 300,
  from: { name: mode === 'bus' ? 'Kozirkata' : null, lat: 43.2, lon: 27.91 },
  to: { name: mode === 'bus' ? 'Pametnika' : null, lat: 43.21, lon: 27.92 },
  line: mode === 'bus' ? { name: '31', color: '#5C8B00', text_color: '#FFFFFF' } : undefined,
  headsign: mode === 'bus' ? 'Railway Station - Vinitsa' : undefined,
  stops: [],
  geometry: '',
});

const plan: Journeys = {
  timetable_estimated: false,
  journeys: [
    {
      departure_time: '2099-12-08T07:02:00.000Z',
      arrival_time: '2099-12-08T07:15:00.000Z',
      duration_seconds: 13 * 60,
      transfers: 0,
      walk_distance_meters: 194,
      walk_seconds: 180,
      best: true,
      legs: [leg('walk', 2), leg('bus', 9), leg('walk', 2)],
    },
  ],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function wrap(children: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('Plan home', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });
  afterEach(() => {
    Object.assign(permission, { granted: false, status: 'denied' });
    useTrip.getState().clear();
    useRiderPosition.setState({ position: undefined });
    jest.mocked(useLocalSearchParams).mockReturnValue({});
  });

  it('leaves A empty without location permission', async () => {
    await render(wrap(<PlanScreen />));
    expect(await screen.findByText('Choose a start')).toBeTruthy();
    expect(screen.getByText('Where to?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Show my location' })).toBeTruthy();
  });

  it('starts from the current location and opens place search for B', async () => {
    Object.assign(permission, { granted: true, status: 'granted' });
    await render(wrap(<PlanScreen />));
    expect(await screen.findByText('Current location')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'To: Where to?' }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/place-search',
      params: { field: 'to' },
    });
  });

  it('shows the routes once B is set, and opens one', async () => {
    Object.assign(permission, { granted: true, status: 'granted' });
    fetchMock.mockImplementation(async (request: Request) =>
      request.url.endsWith('/v1/products')
        ? json({
            products: [
              { code: 'M30', duration_minutes: 30, price_cents: 80, group: true, shareable: true },
              { code: 'H1', duration_minutes: 60, price_cents: 120, group: true, shareable: true },
            ],
          })
        : json(plan),
    );
    useTrip.getState().setEndpoint('to', { kind: 'place', place: seaGarden });
    await render(wrap(<PlanScreen />));

    expect(await screen.findByText('13 min')).toBeTruthy();
    expect(screen.getAllByText('Best').length).toBeGreaterThan(0);
    const request = fetchMock.mock.calls
      .map(([r]) => r as Request)
      .find((r) => r.url.includes('/v1/journeys/plan'))!;
    expect(request.url).toContain('/v1/journeys/plan');
    expect(await request.json()).toMatchObject({
      from: { lat: 43.2, lon: 27.92 },
      to: { lat: 43.2, lon: 27.93 },
      locale: 'en',
    });

    await fireEvent.press(screen.getByRole('button', { name: /^Best, 13 min/ }));
    expect(await screen.findByText('to Railway Station - Vinitsa')).toBeTruthy();
    expect(screen.getByText('Kozirkata')).toBeTruthy();
    // In the top card and at the end of the timeline.
    expect(screen.getAllByText('Sea Garden')).toHaveLength(2);

    // The ride takes 10 min, so with the delay buffer 30 minutes covers it.
    expect(await screen.findByText('30 minutes')).toBeTruthy();
    expect(screen.getByText('Covers this ride · €0.80 each')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign in to buy' })).toBeTruthy();
  });

  it('says when there is no route, or the phone is offline', async () => {
    Object.assign(permission, { granted: true, status: 'granted' });
    fetchMock.mockImplementation(async () => json({ journeys: [], timetable_estimated: false }));
    useTrip.getState().setEndpoint('to', { kind: 'place', place: seaGarden });
    await render(wrap(<PlanScreen />));
    expect(await screen.findByText('No route found')).toBeTruthy();
  });

  it('shows the trip once its ticket is bought, instead of the routes', async () => {
    Object.assign(permission, { granted: true, status: 'granted' });
    fetchMock.mockImplementation(async () => json(plan));
    useTrip.getState().setEndpoint('to', { kind: 'place', place: seaGarden });
    // In 2099, so the first walk, to the stop, is still to come.
    const later = (iso: string) => iso.replace('2026', '2099');
    const journey = plan.journeys[0]!;
    useTrip.getState().setBuyingFor({
      journey: {
        ...journey,
        legs: journey.legs.map((l) => ({
          ...l,
          departure_time: later(l.departure_time),
          arrival_time: later(l.arrival_time),
        })),
      },
      toLabel: 'Sea Garden',
    });
    useTrip.getState().startBought();
    await render(wrap(<PlanScreen />));

    expect(await screen.findByText('Walk to your stop')).toBeTruthy();
    expect(screen.queryByText('Routes')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'End trip' }));
    expect(useTrip.getState().travelling).toBeUndefined();
    expect(await screen.findByText('Where to?')).toBeTruthy();
  });

  it('shows a line from the Schedule’s Show on map, and closes it', async () => {
    const stop = (id: string, name: string, minutes: number) => ({
      id,
      name,
      lat: 43.2,
      lon: 27.91 + minutes / 1000,
      minutes,
    });
    const bus = (direction: number) => ({
      id: `p${direction}`,
      direction,
      lat: 43.2,
      lon: 27.912,
      heading: 90,
      next_stop: stop('c', 'Opera', 4),
      next_at: '2026-12-13T10:04:00.000Z',
    });
    fetchMock.mockImplementation(async (request: Request) =>
      request.url.includes('/vehicles')
        ? json({ at: '2026-12-13T10:02:00.000Z', in_timetable: true, vehicles: [bus(1)] })
        : request.url.includes('/v1/lines/')
          ? json({
              line: {
                id: '1:9',
                name: '9',
                mode: 'bus',
                color: '#326B00',
                from: 'Railway Station',
                to: 'Republika',
              },
              date: '2026-12-13',
              in_timetable: true,
              directions: [
                {
                  id: 0,
                  to: 'Republika',
                  stops: [stop('a', 'Railway Station', 0), stop('b', 'Republika', 8)],
                  shape: null,
                  trips: 30,
                  every_minutes: 10,
                  first_departure: null,
                  last_departure: null,
                },
                {
                  id: 1,
                  to: 'Railway Station',
                  stops: [
                    stop('b', 'Republika', 0),
                    stop('c', 'Opera', 4),
                    stop('a', 'Railway Station', 8),
                  ],
                  shape: null,
                  trips: 28,
                  every_minutes: 10,
                  first_departure: null,
                  last_departure: null,
                },
              ],
            })
          : json({ stops: [] }),
    );
    const asked = () => fetchMock.mock.calls.map(([r]) => (r as Request).url);
    jest.mocked(useLocalSearchParams).mockReturnValue({ line: '1:9', direction: '1' });
    await render(wrap(<PlanScreen />));

    // The direction asked for, in place of the A and B fields.
    expect(await screen.findByText('To Railway Station')).toBeTruthy();
    // The stops, and how many buses run this way by the timetable.
    expect(await screen.findByText('3 stops · 1 running by the timetable')).toBeTruthy();
    expect(asked().some((url) => url.includes('/v1/lines/1%3A9/vehicles?'))).toBe(true);
    expect(asked().find((url) => url.includes('/vehicles'))).toContain('direction=1');
    expect(screen.queryByText('Where to?')).toBeNull();
    expect(asked().some((url) => url.includes('/v1/lines/1%3A9'))).toBe(true);
    expect(router.setParams).toHaveBeenCalledWith({ line: undefined, direction: undefined });

    jest.mocked(useLocalSearchParams).mockReturnValue({});
    await fireEvent.press(screen.getByRole('button', { name: 'Close the line' }));
    expect(await screen.findByText('Where to?')).toBeTruthy();
  });

  it('asks for a start when location is off', async () => {
    useTrip.getState().setEndpoint('to', { kind: 'place', place: seaGarden });
    await render(wrap(<PlanScreen />));
    expect(await screen.findByText('Where are you starting?')).toBeTruthy();
    const urls = fetchMock.mock.calls.map((call) => String((call[0] as Request).url));
    expect(urls.filter((url) => url.includes('/v1/journeys'))).toEqual([]);
  });
});

describe('Place search', () => {
  const fetchMock = jest.fn();
  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  beforeEach(() => useRecentPlaces.setState({ places: [] }));

  function renderSearch(text: string, onChoose = jest.fn(), onChooseOnMap = jest.fn()) {
    return render(
      wrap(
        <PlaceSearch
          title="Where to?"
          text={text}
          onText={jest.fn()}
          onClose={jest.fn()}
          onChoose={onChoose}
          onChooseOnMap={onChooseOnMap}
        />,
      ),
    );
  }

  it('shows recent places and Choose on map before typing', async () => {
    useRecentPlaces.setState({ places: [seaGarden] });
    const onChoose = jest.fn();
    const onChooseOnMap = jest.fn();
    await renderSearch('', onChoose, onChooseOnMap);
    expect(screen.getByRole('header', { name: 'Recent' })).toBeTruthy();
    expect(screen.queryByText('Search for a street or a place in Varna')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sea Garden, Primorski, Varna' }));
    expect(onChoose).toHaveBeenCalledWith({ kind: 'place', place: seaGarden });
    await fireEvent.press(screen.getByRole('button', { name: 'Choose on map' }));
    expect(onChooseOnMap).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('clears recent places', async () => {
    useRecentPlaces.setState({ places: [seaGarden] });
    await renderSearch('');
    await fireEvent.press(screen.getByRole('button', { name: 'Clear recent places' }));
    expect(screen.queryByText('Sea Garden')).toBeNull();
  });

  it('asks for more letters before searching', async () => {
    await renderSearch('a');
    expect(screen.getByText('Search for a street or a place in Varna')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('lists places and chooses one', async () => {
    fetchMock.mockImplementation(async () => json({ places: [seaGarden] }));
    const onChoose = jest.fn();
    await renderSearch('sea gar', onChoose);
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Sea Garden, Primorski, Varna' }),
    );
    expect(onChoose).toHaveBeenCalledWith({ kind: 'place', place: seaGarden });
    expect(String((fetchMock.mock.calls[0]![0] as Request).url)).toContain('q=sea%20gar');
  });

  it('says when nothing matches or the phone is offline', async () => {
    fetchMock.mockImplementation(async () => json({ places: [] }));
    await renderSearch('zzz');
    expect(await screen.findByText('Nothing found for “zzz” in Varna')).toBeTruthy();
  });

  it('says when the phone is offline', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await renderSearch('opera');
    expect(await screen.findByText("You're offline. Connect to search for places.")).toBeTruthy();
  });
});
