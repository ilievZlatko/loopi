import { cleanCodeTyping, parseClaimInput, scannedClaimCode, spacedCode } from '../sharing';

jest.mock('@/core/api/api', () => ({ api: {}, useSession: () => ({ status: 'signedIn' }) }));

describe('parseClaimInput', () => {
  it.each([
    ['K7M2QXR', 'K7M2QXR'],
    ['k7m 2qxr', 'K7M2QXR'],
    ['K7M-2QXR', 'K7M2QXR'],
    ['loopi://claim/K7M2QXR', 'K7M2QXR'],
    ['Open loopi://claim/K7M2QXR or type K7M 2QXR in Loopi', 'K7M2QXR'],
    ['  loopi://claim/k7m2qxr  ', 'K7M2QXR'],
  ])('reads %j as %j', (input, code) => {
    expect(parseClaimInput(input)).toBe(code);
  });

  it.each([['K7M2QX'], ['K7M2QXRR'], ['K0M2QXR'], ['KIM2QXR'], ['']])(
    'finds no code in %j',
    (input) => {
      expect(parseClaimInput(input)).toBeUndefined();
    },
  );
});

describe('cleanCodeTyping', () => {
  it('keeps only code symbols, in upper case, at most 7', () => {
    expect(cleanCodeTyping('k7m 2q-x r9')).toBe('K7M2QXR');
    expect(cleanCodeTyping('o0i1l')).toBe('');
  });
});

describe('spacedCode', () => {
  it('splits a code for reading out', () => {
    expect(spacedCode('K7M2QXR')).toBe('K7M 2QXR');
  });
});

describe('scannedClaimCode', () => {
  it('reads a Loopi claim link or a bare code', () => {
    expect(scannedClaimCode('loopi://claim/K7M2QXR')).toBe('K7M2QXR');
    expect(scannedClaimCode('https://loopi.app/claim/k7m2qxr?from=share')).toBe('K7M2QXR');
    expect(scannedClaimCode(' K7M 2QXR ')).toBe('K7M2QXR');
  });

  it("doesn't pick a code out of some other QR", () => {
    expect(scannedClaimCode('Wi-Fi: K7M2QXR')).toBeUndefined();
    expect(scannedClaimCode('https://evil.example/pay?next=claim/K7M2QXR')).toBeUndefined();
    expect(scannedClaimCode('https://example.com/menu')).toBeUndefined();
    expect(scannedClaimCode('K7M2QX0')).toBeUndefined();
  });
});
