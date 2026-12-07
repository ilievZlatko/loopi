import { locationStatus } from '../location-status';

describe('locationStatus', () => {
  it('is granted when the rider allowed it', () => {
    expect(locationStatus({ granted: true, status: 'granted' as never, canAskAgain: true })).toBe(
      'granted',
    );
  });

  it('is unknown before the rider was asked', () => {
    expect(
      locationStatus({ granted: false, status: 'undetermined' as never, canAskAgain: true }),
    ).toBe('unknown');
  });

  it('tells a "no" we can ask again from one only Settings can change', () => {
    expect(locationStatus({ granted: false, status: 'denied' as never, canAskAgain: true })).toBe(
      'denied',
    );
    expect(locationStatus({ granted: false, status: 'denied' as never, canAskAgain: false })).toBe(
      'blocked',
    );
  });
});
