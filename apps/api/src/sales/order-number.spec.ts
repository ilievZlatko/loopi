import { orderNumber } from './order-number';

describe('orderNumber', () => {
  it('turns the start of the order ID into LP-XXXX-XXXX', () => {
    expect(orderNumber('00000000-0000-4000-8000-000000000000')).toBe('LP-0000-0000');
    expect(orderNumber('ffffffff-ff00-4000-8000-000000000000')).toBe('LP-ZZZZ-ZZZZ');
    expect(orderNumber('0123456789-ab')).toMatch(
      /^LP-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/,
    );
  });

  it('is the same for the same order and differs between orders', () => {
    const a = '3f2a9c10-7b4e-4d2a-9e1f-0a1b2c3d4e5f';
    expect(orderNumber(a)).toBe(orderNumber(a));
    expect(orderNumber(a)).not.toBe(orderNumber('3f2a9c11-7b4e-4d2a-9e1f-0a1b2c3d4e5f'));
  });
});
