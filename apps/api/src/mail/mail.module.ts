import { Global, Module } from '@nestjs/common';

import { CONFIG, type Config } from '../common/config';
import { DisabledMailer, Mailer, SmtpMailer } from './mailer';

@Global()
@Module({
  providers: [
    {
      provide: Mailer,
      inject: [CONFIG],
      useFactory: (c: Config) =>
        c.LOOPI_SMTP_ADDR
          ? new SmtpMailer(c.LOOPI_SMTP_ADDR, c.LOOPI_MAIL_FROM)
          : new DisabledMailer(),
    },
  ],
  exports: [Mailer],
})
export class MailModule {}
