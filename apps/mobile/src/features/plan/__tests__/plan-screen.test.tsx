import { render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';

import PlanScreen from '@/app/(tabs)/index';

jest.mock('expo-router', () => ({ router: { navigate: jest.fn() } }));
jest.mock('@maplibre/maplibre-react-native', () => {
  const { View } = jest.requireActual<typeof ReactNative>('react-native');
  const Pass = ({ children }: { children?: React.ReactNode }) => <View>{children}</View>;
  return { Map: Pass, Camera: Pass, Marker: Pass };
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

describe('Plan home', () => {
  afterEach(() => {
    Object.assign(permission, { granted: false, status: 'denied' });
  });

  it('leaves A empty without location permission', async () => {
    await render(<PlanScreen />);
    expect(await screen.findByText('Choose a start')).toBeTruthy();
    expect(screen.getByText('Where to?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Show my location' })).toBeTruthy();
  });

  it('starts from the current location when the rider allows it', async () => {
    Object.assign(permission, { granted: true, status: 'granted' });
    await render(<PlanScreen />);
    expect(await screen.findByText('Current location')).toBeTruthy();
  });
});
