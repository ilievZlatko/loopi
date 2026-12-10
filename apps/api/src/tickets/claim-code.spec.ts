import {
  CODE_LENGTH,
  claimLink,
  hashClaimCode,
  newClaimCode,
  normalizeClaimCode,
} from './claim-code';

describe('claim codes', () => {
  it('are 7 symbols a friend can read out without mixing them up', () => {
    for (let i = 0; i < 200; i++) {
      const code = newClaimCode();
      expect(code).toHaveLength(CODE_LENGTH);
      expect(code).toMatch(/^[A-HJKMNP-Z2-9]+$/);
    }
  });

  it('accept what a friend types: lower case, spaces and dashes', () => {
    expect(normalizeClaimCode(' k7m-2qx r ')).toBe('K7M2QXR');
  });

  it.each([['K7M2QX'], ['K7M2QXRR'], ['K0M2QXR'], ['K1M2QXR'], ['../../x']])(
    'refuse %s',
    (input) => {
      expect(normalizeClaimCode(input)).toBeUndefined();
    },
  );

  it('are kept only as a hash', () => {
    expect(hashClaimCode('K7M2QXR')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashClaimCode('K7M2QXR')).not.toContain('K7M2QXR');
  });

  it('open the app on the claim screen', () => {
    expect(claimLink('K7M2QXR')).toBe('loopi://claim/K7M2QXR');
  });
});
