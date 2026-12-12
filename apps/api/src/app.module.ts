import { DynamicModule, Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AuthModule } from './auth/auth.module';
import { AuthnModule } from './authn/authn.module';
import { Clock, SystemClock } from './common/clock';
import { CONFIG, type Config } from './common/config';
import { DatabaseModule } from './database/database.module';
import { HealthController } from './health/health.controller';
import { JourneysModule } from './journeys/journeys.module';
import { MailModule } from './mail/mail.module';
import { PlacesModule } from './places/places.module';
import { SalesModule } from './sales/sales.module';
import { SigningModule } from './signing/signing.module';
import { TicketsModule } from './tickets/tickets.module';
import { UsersModule } from './users/users.module';

@Global()
@Module({})
class CoreModule {
  static forRoot(config: Config): DynamicModule {
    return {
      module: CoreModule,
      providers: [
        { provide: CONFIG, useValue: config },
        { provide: Clock, useClass: SystemClock },
      ],
      exports: [CONFIG, Clock],
    };
  }
}

/** The whole API. A modular monolith: one module per area. */
@Module({})
export class AppModule {
  static forRoot(config: Config): DynamicModule {
    return {
      module: AppModule,
      imports: [
        CoreModule.forRoot(config),
        // Every route is limited: tighter limits are set per route, this is the fallback.
        ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
        DatabaseModule,
        MailModule,
        AuthnModule,
        UsersModule,
        AuthModule,
        JourneysModule,
        PlacesModule,
        SigningModule,
        TicketsModule,
        SalesModule,
      ],
      controllers: [HealthController],
      providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
    };
  }
}
