import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { Logger } from '@nestjs/common';

import { FakeClock } from '../common/clock';
import { HttpAlarmSender, MemoryAlarmSender } from './alarm-sender';
import { AlarmsService } from './alarms.service';

const minute = 60_000;

beforeAll(() => Logger.overrideLogger(false));

describe('AlarmsService', () => {
  let clock: FakeClock;
  let sender: MemoryAlarmSender;
  let alarms: AlarmsService;

  beforeEach(() => {
    clock = new FakeClock();
    sender = new MemoryAlarmSender();
    alarms = new AlarmsService(sender, clock);
  });

  it('tells about a problem once, and once when it is over', async () => {
    for (let i = 0; i < 3; i++) await alarms.raise('feed', { text: 'Silent.' });
    await alarms.clear('feed', 'Back.');
    await alarms.clear('feed', 'Back.');
    expect(sender.sent).toEqual(['Loopi: Silent.', 'Loopi: Back.']);
  });

  it('says nothing about a short hiccup', async () => {
    const problem = { text: 'Silent.', afterMs: 5 * minute };
    await alarms.raise('feed', problem);
    clock.advance(4 * minute);
    await alarms.raise('feed', problem);
    await alarms.clear('feed', 'Back.');
    clock.advance(2 * minute);
    await alarms.raise('feed', problem);
    expect(sender.sent).toEqual([]);

    clock.advance(5 * minute);
    await alarms.raise('feed', problem);
    expect(sender.sent).toEqual(['Loopi: Silent.']);
  });

  it('tells again when it gets worse, not when only the words change', async () => {
    await alarms.raise('varna', { text: 'Ends in 2 days.', stage: 'ends' });
    await alarms.raise('varna', { text: 'Ends in 1 day.', stage: 'ends' });
    await alarms.raise('varna', { text: 'Ended.', stage: 'ended' });
    expect(sender.sent).toEqual(['Loopi: Ends in 2 days.', 'Loopi: Ended.']);
  });

  it('tries again until a message gets through', async () => {
    sender.error = new Error('no network');
    await alarms.raise('feed', { text: 'Silent.' });
    sender.error = undefined;
    await alarms.raise('feed', { text: 'Silent.' });
    sender.error = new Error('no network');
    await alarms.clear('feed', 'Back.');
    sender.error = undefined;
    await alarms.clear('feed', 'Back.');
    expect(sender.sent).toEqual(['Loopi: Silent.', 'Loopi: Back.']);
  });

  it('forgets a pause only for a problem nobody was told about', async () => {
    const problem = { text: 'Silent.', afterMs: 5 * minute };
    await alarms.raise('feed', problem);
    alarms.pause('feed');
    clock.advance(6 * minute);
    await alarms.raise('feed', problem);
    expect(sender.sent).toEqual([]);

    clock.advance(6 * minute);
    await alarms.raise('feed', problem);
    alarms.pause('feed');
    await alarms.clear('feed', 'Back.');
    expect(sender.sent).toEqual(['Loopi: Silent.', 'Loopi: Back.']);
  });
});

describe('HttpAlarmSender', () => {
  let server: Server;
  let url: string;
  let status = 200;
  const got: { type?: string; body: string }[] = [];

  beforeAll(async () => {
    server = createServer((req, res) => {
      const parts: Buffer[] = [];
      req.on('data', (part: Buffer) => parts.push(part));
      req.on('end', () => {
        got.push({ type: req.headers['content-type'], body: Buffer.concat(parts).toString() });
        res.writeHead(status).end();
      });
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/my-secret-topic`;
  });

  afterAll(() => new Promise((done) => server.close(done)));

  it('posts plain text', async () => {
    await new HttpAlarmSender(url).send('Loopi: Център');
    expect(got).toEqual([{ type: 'text/plain; charset=utf-8', body: 'Loopi: Център' }]);
  });

  it('fails without naming the address', async () => {
    status = 500;
    const failed = new HttpAlarmSender(url).send('x').catch((e: Error) => e.message);
    await expect(failed).resolves.toBe('the alarm address answered 500');
  });
});
