import type { CreatedOrder, Product } from '@loopi/api-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type * as ReactNative from 'react-native';

import { Checkout } from '../Checkout';

let mockUuid = 0;
jest.mock('expo-crypto', () => ({ randomUUID: () => `key-${++mockUuid}-0000` }));
jest.mock('react-native-reanimated', () => {
  const { View } = jest.requireActual<typeof ReactNative>('react-native');
  // Entering animations chain .delay().duration().easing(): each step returns the same builder.
  const builder: Record<string, unknown> = {};
  for (const step of ['delay', 'duration', 'easing']) builder[step] = () => builder;
  return {
    __esModule: true,
    default: { View },
    Easing: { bezier: () => (t: number) => t },
    FadeIn: builder,
    FadeInDown: builder,
    useReducedMotion: () => false,
    useSharedValue: (initial: number) => ({ get: () => initial, set: () => undefined }),
    useAnimatedStyle: (style: () => object) => style(),
    withTiming: (to: number) => to,
    withDelay: (_ms: number, value: number) => value,
  };
});

const m30: Product = {
  code: 'M30',
  duration_minutes: 30,
  price_cents: 80,
  group: true,
  shareable: true,
};
const week: Product = {
  code: 'WEEK',
  duration_minutes: 10080,
  price_cents: 1000,
  group: false,
  shareable: false,
};

const order = (riders: number): CreatedOrder => ({
  id: 'o1',
  number: 'LP-0000-0001',
  product_code: 'M30',
  riders,
  unit_price_cents: 80,
  total_cents: 80 * riders,
  activate_now: false,
  payment_label: 'Test card ·· 4242',
  created_at: '2026-12-07T10:00:00Z',
  paid_at: '2026-12-07T10:00:00Z',
  tickets: Array.from({ length: riders }, (_, i) => ({
    id: `t${i}`,
    order_id: 'o1',
    product_code: 'M30',
    duration_minutes: 30,
    status: 'ready' as const,
    created_at: '2026-12-07T10:00:00Z',
    ready_until: '2027-12-07T10:00:00Z',
    activated_at: null,
    valid_until: null,
    for_companion: false,
    shared_until: null,
  })),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function show(
  product: Product,
  riders = 1,
  extra: { activateNow?: boolean; ownRideUntil?: string } = {},
) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Checkout
        product={product}
        initialRiders={riders}
        onClose={jest.fn()}
        onViewTickets={jest.fn()}
        {...extra}
      />
    </QueryClientProvider>,
  );
}

describe('Checkout', () => {
  const fetchMock = jest.fn();
  const keys = () =>
    fetchMock.mock.calls.map(([request]) => (request as Request).headers.get('Idempotency-Key'));

  beforeEach(() => {
    fetchMock.mockReset();
    global.fetch = fetchMock;
  });

  it('buys for the chosen riders and shows the tickets', async () => {
    fetchMock.mockImplementation(async () => json(order(3), 201));
    await show(m30, 2);
    expect(screen.getByText('€1.60')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'One more rider' }));
    expect(screen.getByText('€2.40')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue to payment' }));
    expect(screen.getByText('Test payment')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay €2.40' }));

    expect(await screen.findByText("You're all set")).toBeTruthy();
    expect(screen.getByText('× 3')).toBeTruthy();
    const request = fetchMock.mock.calls[0]![0] as Request;
    expect(request.url).toContain('/v1/orders');
    expect(await request.json()).toEqual({
      product_code: 'M30',
      riders: 3,
      activate_now: false,
      payment_method: 'test_card',
    });
  });

  it('keeps the key after a lost connection, and takes a new one after a decline', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(
        json({ error: { code: 'payment_declined', message: 'Declined' } }, 402),
      )
      .mockResolvedValueOnce(json(order(1), 201));
    await show(m30);
    await fireEvent.press(screen.getByRole('button', { name: 'Continue to payment' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Pay €0.80' }));
    expect(await screen.findByText(/No connection/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay €0.80' }));
    expect(await screen.findByText(/was declined/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Pay €0.80' }));
    expect(await screen.findByText("You're all set")).toBeTruthy();

    const [first, retry, afterDecline] = keys();
    expect(retry).toBe(first);
    expect(afterDecline).not.toBe(first);
  });

  it('keeps a new ticket for later while the rider’s own runs', async () => {
    fetchMock.mockImplementation(async () => json(order(1), 201));
    await show(m30, 1, { activateNow: true, ownRideUntil: '2026-12-07T10:30:00Z' });
    expect(screen.queryByRole('radio', { name: 'Activate now' })).toBeNull();
    expect(screen.getByText(/so this one waits in My tickets/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Continue to payment' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Pay €0.80' }));
    expect(await screen.findByText("You're all set")).toBeTruthy();
    const request = fetchMock.mock.calls[0]![0] as Request;
    expect(await request.json()).toMatchObject({ activate_now: false });
  });

  it('keeps a pass to one rider', async () => {
    await show(week, 3);
    expect(screen.queryByRole('button', { name: 'One more rider' })).toBeNull();
    expect(screen.getByText('Personal ticket')).toBeTruthy();
    expect(screen.getByText('1 × €10.00')).toBeTruthy();
  });
});
