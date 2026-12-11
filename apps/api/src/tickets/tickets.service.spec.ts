import { FakeClock } from '../common/clock';
import { TicketStatus } from './tickets.dto';
import { activationRefusal, ownRideUntil, readyUntil, ticketStatus } from './tickets.service';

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

describe('one ticket at a time for the rider’s own ride', () => {
  const minute = 60_000;
  const single = { personal: false };
  const pass = { personal: true };
  let clock: FakeClock;
  /** Started now for `minutes`, for the rider or for a companion. */
  const running = (minutes: number, forCompanion = false) => ({
    forCompanion,
    validUntil: new Date(clock.now().getTime() + minutes * minute),
  });

  beforeEach(() => {
    clock = new FakeClock();
  });

  it('refuses a second ticket while the rider’s own runs, and allows it once it ends', () => {
    const held = [running(30)];
    clock.advance(29 * minute);
    expect(activationRefusal(single, held, false, clock.now())?.code).toBe('ticket_already_active');
    expect(activationRefusal(pass, held, false, clock.now())?.code).toBe('ticket_already_active');
    clock.advance(minute);
    expect(activationRefusal(single, held, false, clock.now())).toBeNull();
    expect(activationRefusal(pass, held, false, clock.now())).toBeNull();
  });

  it('lets a ticket start for a companion while the rider’s own runs', () => {
    expect(activationRefusal(single, [running(30)], true, clock.now())).toBeNull();
  });

  it('never starts a week or month pass for a companion', () => {
    expect(activationRefusal(pass, [], true, clock.now())?.code).toBe('personal_ticket');
  });

  it('doesn’t count a companion’s ticket as the rider’s ride', () => {
    const held = [running(60, true)];
    expect(ownRideUntil(held, clock.now())).toBeNull();
    expect(activationRefusal(single, held, false, clock.now())).toBeNull();
  });

  it('ends the ride with the latest of the rider’s own running tickets', () => {
    const held = [
      running(30),
      running(90),
      running(600, true),
      { forCompanion: false, validUntil: null },
    ];
    expect(ownRideUntil(held, clock.now())).toEqual(new Date(clock.now().getTime() + 90 * minute));
    clock.advance(90 * minute);
    expect(ownRideUntil(held, clock.now())).toBeNull();
  });
});
