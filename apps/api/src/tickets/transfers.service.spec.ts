import { TransferStatus } from './transfers.dto';
import { firstName, transferStatus } from './transfers.service';

const at = (iso: string) => new Date(iso);

describe('transferStatus', () => {
  const open = { claimedAt: null, revokedAt: null, expiresAt: at('2026-12-08T10:00:00Z') };

  it.each([
    ['pending while it can be claimed', open, '2026-12-08T09:59:59Z', TransferStatus.Pending],
    ['expired after 24 hours', open, '2026-12-08T10:00:00Z', TransferStatus.Expired],
    [
      'claimed once a friend took it, even later',
      { ...open, claimedAt: at('2026-12-07T12:00:00Z') },
      '2026-12-09T00:00:00Z',
      TransferStatus.Claimed,
    ],
    [
      'revoked once the sender took it back',
      { ...open, revokedAt: at('2026-12-07T12:00:00Z') },
      '2026-12-07T13:00:00Z',
      TransferStatus.Revoked,
    ],
  ])('is %s', (_, transfer, now, status) => {
    expect(transferStatus(transfer, at(now))).toBe(status);
  });
});

describe('firstName', () => {
  it.each([
    ['Maria Petrova', 'Maria'],
    ['  Ivan  ', 'Ivan'],
    ['', null],
    [null, null],
  ])('of %j is %j', (name, first) => {
    expect(firstName(name)).toBe(first);
  });
});
