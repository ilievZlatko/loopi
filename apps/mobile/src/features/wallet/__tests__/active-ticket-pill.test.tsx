import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type * as React from 'react';
import type * as ReactNative from 'react-native';

import { ActiveTicketPill } from '../ActiveTicketPill';
import { useHidePill } from '../pill';
import type { StoredCredential } from '../wallet';

jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof ReactNative>('react-native');
  const fade = { duration: () => undefined };
  return {
    __esModule: true,
    default: { View },
    FadeInDown: fade,
    FadeOutDown: fade,
    useReducedMotion: () => true,
  };
});

const mockFocus: { cleanup?: () => void } = {};
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => (() => void) | void) => {
    const { useEffect } = jest.requireActual<typeof React>('react');
    useEffect(() => {
      const cleanup = effect();
      mockFocus.cleanup = cleanup ?? undefined;
      return cleanup;
    }, [effect]);
  },
}));

const mockCredentials: StoredCredential[] = [];
jest.mock('../useWallet', () => ({
  useActiveCredentials: () => mockCredentials,
  useNow: () => Date.parse('2026-12-08T10:10:00Z'),
}));

const credential: StoredCredential = {
  userId: 'u1',
  signed: 'x',
  ticketIds: ['t0'],
  productCode: 'M30',
  validFrom: Date.parse('2026-12-08T10:00:00Z'),
  validUntil: Date.parse('2026-12-08T10:30:00Z'),
  serverOffsetMs: 0,
};

function Planning({ planning }: { planning: boolean }) {
  useHidePill(planning);
  return null;
}

beforeEach(() => {
  mockCredentials.length = 0;
});

describe('ActiveTicketPill', () => {
  it('shows nothing without a running ticket', async () => {
    await render(<ActiveTicketPill />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the time left and opens the QR code', async () => {
    mockCredentials.push(credential);
    await render(<ActiveTicketPill />);
    expect(screen.getByText('20 min left')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button'));
    expect(router.push).toHaveBeenCalledWith('/active-ticket');
  });

  it('steps aside while a screen with a sheet is in front', async () => {
    mockCredentials.push(credential);
    const view = await render(
      <>
        <Planning planning />
        <ActiveTicketPill />
      </>,
    );
    expect(screen.queryByRole('button')).toBeNull();
    await view.rerender(
      <>
        <Planning planning={false} />
        <ActiveTicketPill />
      </>,
    );
    await act(async () => {});
    expect(screen.getByRole('button')).toBeOnTheScreen();
  });
});
