import { TicketStatus } from './tickets.dto';
import { readyUntil, ticketStatus } from './tickets.service';

const at = (iso: string) => new Date(iso);

describe('ticketStatus', () => {
  const ready = {
    readyUntil: at('2027-12-07T10:00:00Z'),
    activatedAt: null,
    validUntil: null,
    sharedUntil: null,
  };
  const shared = { ...ready, sharedUntil: at('2026-12-08T10:00:00Z') };
  const active = {
    readyUntil: at('2027-12-07T10:00:00Z'),
    activatedAt: at('2026-12-07T10:00:00Z'),
    validUntil: at('2026-12-07T10:30:00Z'),
    sharedUntil: null,
  };

  it.each([
    ['ready before it is activated', ready, '2026-12-07T10:00:00Z', TicketStatus.Ready],
    ['expired when never activated in time', ready, '2027-12-07T10:00:00Z', TicketStatus.Expired],
    ['active while its time runs', active, '2026-12-07T10:29:59Z', TicketStatus.Active],
    ['expired the moment its time ends', active, '2026-12-07T10:30:00Z', TicketStatus.Expired],
    ['shared while a friend can claim it', shared, '2026-12-08T09:59:59Z', TicketStatus.Shared],
    ['ready again once the share runs out', shared, '2026-12-08T10:00:00Z', TicketStatus.Ready],
  ])('is %s', (_, ticket, now, status) => {
    expect(ticketStatus(ticket, at(now))).toBe(status);
  });
});

describe('readyUntil', () => {
  it('is 12 months after purchase', () => {
    expect(readyUntil(at('2026-12-07T10:00:00Z')).toISOString()).toBe('2027-12-07T10:00:00.000Z');
  });
});
