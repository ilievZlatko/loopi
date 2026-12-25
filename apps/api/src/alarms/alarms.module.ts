import { Module } from '@nestjs/common';

import { CONFIG, type Config } from '../common/config';
import { AlarmSender, HttpAlarmSender, LogOnlyAlarmSender } from './alarm-sender';
import { AlarmsService } from './alarms.service';

/** Messages to whoever runs Loopi. Owns no tables. Each module watches its own things. */
@Module({
  providers: [
    AlarmsService,
    {
      provide: AlarmSender,
      inject: [CONFIG],
      useFactory: (c: Config) =>
        c.LOOPI_ALARM_URL ? new HttpAlarmSender(c.LOOPI_ALARM_URL) : new LogOnlyAlarmSender(),
    },
  ],
  exports: [AlarmsService],
})
export class AlarmsModule {}
