import { Injectable, Logger } from '@nestjs/common';

import { Clock } from '../common/clock';
import { AlarmSender } from './alarm-sender';

export interface Problem {
  /** What is wrong, in a sentence whoever runs Loopi understands. */
  text: string;
  /** How long it has to last before it counts, so that a short hiccup says nothing. */
  afterMs?: number;
  /** A problem that gets worse is told again when this changes. */
  stage?: string;
}

interface Raised {
  since: number;
  logged?: string;
  sent?: string;
}

/**
 * Tells about a problem once when it starts and once when it's over, however
 * often it is reported. After a restart, one that is still there is told again.
 */
@Injectable()
export class AlarmsService {
  private readonly logger = new Logger('Alarm');
  private readonly raised = new Map<string, Raised>();
  /** Whether the last message didn't get through, to log that once. */
  private failing = false;

  constructor(
    private readonly sender: AlarmSender,
    private readonly clock: Clock,
  ) {}

  /** Report a problem for as long as it lasts. */
  async raise(key: string, { text, afterMs = 0, stage = '' }: Problem): Promise<void> {
    const now = this.clock.now().getTime();
    const problem = this.raised.get(key) ?? { since: now };
    this.raised.set(key, problem);
    if (now - problem.since < afterMs) return;
    if (problem.logged !== stage) {
      this.logger.warn(text);
      problem.logged = stage;
    }
    // One that didn't get through is sent again the next time it's reported.
    if (problem.sent !== stage && (await this.send(text))) problem.sent = stage;
  }

  /** The problem is over. Says so when it was told. */
  async clear(key: string, text: string): Promise<void> {
    const problem = this.raised.get(key);
    if (!problem) return;
    if (problem.logged !== undefined) this.logger.log(text);
    problem.logged = undefined;
    // Kept when it doesn't get through: "over" matters as much as "started".
    if (problem.sent !== undefined && !(await this.send(text))) return;
    this.raised.delete(key);
  }

  /** Nothing can be said about it now. One that wasn't told yet starts again from zero. */
  pause(key: string): void {
    const problem = this.raised.get(key);
    if (problem?.logged === undefined && problem?.sent === undefined) this.raised.delete(key);
  }

  private async send(text: string): Promise<boolean> {
    try {
      await this.sender.send(`Loopi: ${text}`);
      this.failing = false;
      return true;
    } catch (error) {
      if (!this.failing) this.logger.error(`Alarm not sent: ${(error as Error).message}`);
      this.failing = true;
      return false;
    }
  }
}
