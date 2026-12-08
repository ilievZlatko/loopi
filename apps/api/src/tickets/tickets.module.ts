import { Module } from '@nestjs/common';

import { SigningModule } from '../signing/signing.module';
import { UsersModule } from '../users/users.module';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

/** The rider's tickets, their lifecycle and their signed credentials. Owns `tickets`. */
@Module({
  imports: [UsersModule, SigningModule],
  controllers: [TicketsController],
  providers: [TicketsService],
  exports: [TicketsService],
})
export class TicketsModule {}
