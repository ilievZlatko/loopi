import { Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

/** Sends email. SMTP in development (Mailpit) and later in production. */
export abstract class Mailer {
  /** Whether emails go out. */
  readonly isOn: boolean = true;

  abstract send(message: MailMessage): Promise<void>;
}

export class SmtpMailer extends Mailer {
  private readonly transport: Transporter;

  constructor(
    address: string,
    private readonly from: string,
  ) {
    super();
    const [host, port] = splitHostPort(address);
    this.transport = createTransport({ host, port, secure: false });
  }

  async send(message: MailMessage): Promise<void> {
    await this.transport.sendMail({ from: this.from, ...message });
  }
}

/** Used when no SMTP server is set: drops the email and says so. */
export class DisabledMailer extends Mailer {
  override readonly isOn = false;
  private readonly logger = new Logger('Mail');

  async send(): Promise<void> {
    this.logger.warn('Email not sent: LOOPI_SMTP_ADDR is not set.');
  }
}

/** Keeps sent email in memory. For tests. */
export class MemoryMailer extends Mailer {
  override isOn = true;
  readonly sent: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    this.sent.push(message);
  }
}

function splitHostPort(address: string): [string, number] {
  const index = address.lastIndexOf(':');
  if (index < 0) return [address, 25];
  return [address.slice(0, index), Number(address.slice(index + 1))];
}
