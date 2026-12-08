import { fireEvent, render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';

import vectors from '../../../../../../docs/ticket-qr-vectors.json';
import { ActiveTicket } from '../ActiveTicket';
import type { StoredCredential } from '../wallet';

jest.mock('react-native-qrcode-svg', () => {
  const { Text } = jest.requireActual<typeof ReactNative>('react-native');
  return ({ value }: { value: string }) => <Text testID="qr">{value}</Text>;
});
jest.mock('../brightness', () => ({ useBrightScreen: jest.fn() }));

const mockState = {
  credentials: [] as StoredCredential[],
  loaded: true,
  failed: false,
  activeTickets: 0,
};
jest.mock('../useWallet', () => ({
  useActiveCredentials: () => mockState.credentials,
  useWalletStatus: () => ({ loaded: mockState.loaded, failed: mockState.failed }),
  useFrame: (c?: StoredCredential) => ({ frame: c ? `LP1:${c.signed}` : undefined, nextIn: 12 }),
  useNow: () => Date.parse('2026-12-08T10:10:00Z'),
}));
jest.mock('@/features/tickets/queries', () => ({
  useMyTickets: () => ({
    data: Array.from({ length: mockState.activeTickets }, (_, i) => ({
      id: `t${i}`,
      status: 'active',
    })),
  }),
}));

const credential: StoredCredential = {
  userId: 'u1',
  signed: vectors.signed_credential,
  ticketIds: ['t0', 't1'],
  productCode: 'M30',
  validFrom: Date.parse('2026-12-08T10:00:00Z'),
  validUntil: Date.parse('2026-12-08T10:30:00Z'),
  serverOffsetMs: 0,
};

beforeEach(() => {
  Object.assign(mockState, { credentials: [], loaded: true, failed: false, activeTickets: 0 });
});

describe('ActiveTicket', () => {
  it('shows the QR code, the code to read out and the times', async () => {
    mockState.credentials = [credential];
    mockState.activeTickets = 2;
    await render(<ActiveTicket onClose={jest.fn()} />);
    expect(screen.getByTestId('qr')).toHaveTextContent(`LP1:${vectors.signed_credential}`);
    expect(screen.getByText(vectors.short_code)).toBeOnTheScreen();
    expect(screen.getByText('New code in 12 s')).toBeOnTheScreen();
    expect(screen.getByText('Group ticket · 2 riders')).toBeOnTheScreen();
    expect(screen.getByText('20 min left')).toBeOnTheScreen();
    expect(screen.getByText('12:00')).toBeOnTheScreen();
    expect(screen.getByText('12:30')).toBeOnTheScreen();
  });

  it('closes', async () => {
    const onClose = jest.fn();
    await render(<ActiveTicket onClose={onClose} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('says so when there is no active ticket', async () => {
    await render(<ActiveTicket onClose={jest.fn()} />);
    expect(screen.getByText('No active ticket')).toBeOnTheScreen();
  });

  it('waits while the credential comes in', async () => {
    mockState.activeTickets = 1;
    await render(<ActiveTicket onClose={jest.fn()} />);
    expect(screen.getByText('Getting your ticket ready…')).toBeOnTheScreen();
  });

  it('asks for a connection when the credential could not be fetched', async () => {
    mockState.activeTickets = 1;
    mockState.failed = true;
    await render(<ActiveTicket onClose={jest.fn()} />);
    expect(screen.getByText(/Connect to the internet once/)).toBeOnTheScreen();
  });
});
