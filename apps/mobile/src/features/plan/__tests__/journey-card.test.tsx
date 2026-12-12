import type { Journey, Leg, Product, Ticket } from '@loopi/api-client';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { JourneyCard } from '../JourneyCard';

function leg(mode: Leg['mode'], line?: string): Leg {
  return {
    mode,
    departure_time: '2026-12-08T07:05:00.000Z',
    arrival_time: '2026-12-08T07:20:00.000Z',
    duration_seconds: 900,
    distance_meters: 500,
    from: { name: 'Letishte', lat: 0, lon: 0 },
    to: { name: 'Katedralata', lat: 0, lon: 0 },
    line: line ? { name: line, color: '#5C8B00', text_color: '#FFFFFF' } : undefined,
    stops: [],
    geometry: '',
  };
}

const journey: Journey = {
  departure_time: '2026-12-08T07:00:00.000Z',
  arrival_time: '2026-12-08T07:20:00.000Z',
  duration_seconds: 1200,
  transfers: 0,
  walk_distance_meters: 300,
  walk_seconds: 300,
  best: true,
  legs: [leg('walk'), leg('bus', '409')],
};

const product = { code: 'M30', duration_minutes: 30, price_cents: 80 } as Product;
const now = new Date('2026-12-08T06:58:00.000Z');

describe('JourneyCard', () => {
  it('buys straight from the card, without opening the route', async () => {
    const onPress = jest.fn();
    const onBuy = jest.fn();
    await render(
      <JourneyCard
        journey={journey}
        now={now}
        ticket={{ kind: 'buy', product }}
        onPress={onPress}
        onBuy={onBuy}
      />,
    );
    await fireEvent.press(screen.getByText('Buy €0.80'));
    expect(onBuy).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('offers Buy as a screen reader action on the card', async () => {
    const onBuy = jest.fn();
    await render(
      <JourneyCard
        journey={journey}
        now={now}
        ticket={{ kind: 'buy', product }}
        onPress={jest.fn()}
        onBuy={onBuy}
      />,
    );
    const card = screen.getByRole('button');
    expect(card.props.accessibilityActions).toEqual([
      { name: 'buy', label: 'Buy a ticket for this route, €0.80, and start the trip' },
    ]);
    await fireEvent(card, 'accessibilityAction', { nativeEvent: { actionName: 'buy' } });
    expect(onBuy).toHaveBeenCalledTimes(1);
  });

  it('shows the plain price without onBuy, and no Buy when already covered', async () => {
    const { rerender } = await render(
      <JourneyCard
        journey={journey}
        now={now}
        ticket={{ kind: 'buy', product }}
        onPress={jest.fn()}
      />,
    );
    expect(screen.getByText('€0.80')).toBeTruthy();
    expect(screen.queryByText('Buy €0.80')).toBeNull();

    await rerender(
      <JourneyCard
        journey={journey}
        now={now}
        ticket={{ kind: 'covered', ticket: {} as Ticket }}
        onPress={jest.fn()}
        onBuy={jest.fn()}
      />,
    );
    expect(screen.queryByText(/^Buy/)).toBeNull();
    expect(screen.getByText("You're covered")).toBeTruthy();
  });
});
