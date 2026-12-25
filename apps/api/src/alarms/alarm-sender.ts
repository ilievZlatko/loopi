/** Tells whoever runs Loopi about a problem. Riders never see these. */
export abstract class AlarmSender {
  /** Throws when the message didn't get through. */
  abstract send(message: string): Promise<void>;
}

/**
 * Posts the message as plain text to a web address: what ntfy takes, which shows
 * it on a phone. Not email: Railway's smaller plans don't let that out.
 */
export class HttpAlarmSender extends AlarmSender {
  constructor(
    private readonly url: string,
    private readonly timeoutMs = 10_000,
  ) {
    super();
  }

  async send(message: string): Promise<void> {
    const response = await fetch(this.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: message,
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    // Never the address: whoever knows it can read the alarms.
    if (!response.ok) throw new Error(`the alarm address answered ${response.status}`);
  }
}

/** Used when no address is set: the alarms are only in the API's log. */
export class LogOnlyAlarmSender extends AlarmSender {
  async send(): Promise<void> {}
}

/** Keeps the messages in memory. For tests. */
export class MemoryAlarmSender extends AlarmSender {
  readonly sent: string[] = [];
  error?: Error;

  async send(message: string): Promise<void> {
    if (this.error) throw this.error;
    this.sent.push(message);
  }
}
