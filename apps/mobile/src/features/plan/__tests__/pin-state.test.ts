import { ApiException } from '@/core/api/errors';

import { pinState } from '../pin-state';

const point = { lat: 43.204567, lon: 27.910123 };
const opera = { id: 'N:1', name: 'Opera', address: 'Varna', lat: 43.2046, lon: 27.9101 };
const failed = (code: string) => ({ isPending: false, error: new ApiException(code) });

describe('pinState', () => {
  it('is moving while the map has no settled point', () => {
    expect(pinState(undefined, { isPending: true, error: null }, 'Point on map')).toEqual({
      kind: 'moving',
    });
  });

  it('names the place under the pin', () => {
    expect(pinState(point, { isPending: false, data: opera, error: null }, 'x')).toEqual({
      kind: 'place',
      place: opera,
    });
    expect(pinState(point, { isPending: true, error: null }, 'x')).toEqual({ kind: 'loading' });
  });

  it('keeps an unnamed point usable, rounded to about 10 m', () => {
    expect(pinState(point, failed('place_not_found'), 'Point on map')).toEqual({
      kind: 'unnamed',
      place: {
        id: 'pin:43.2046,27.9101',
        name: 'Point on map',
        address: '',
        lat: 43.2046,
        lon: 27.9101,
      },
    });
  });

  it('refuses points outside the area, offline and other errors', () => {
    expect(pinState(point, failed('outside_service_area'), 'x').kind).toBe('outside');
    expect(pinState(point, failed('offline'), 'x').kind).toBe('offline');
    expect(pinState(point, failed('server_error'), 'x').kind).toBe('error');
  });
});
