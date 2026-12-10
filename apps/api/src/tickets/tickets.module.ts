import { Module } from '@nestjs/common';

import { SigningModule } from '../signing/signing.module';
import { UsersModule } from '../users/users.module';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';
import { TransfersController } from './transfers.controller';
import { TransfersService } from './transfers.service';

/**
 * The rider's tickets, their lifecycle, their signed credentials and sharing
 * them with friends. Owns `tickets` and `transfers`.
 */
@Module({
  imports: [UsersModule, SigningModule],
  controllers: [TicketsController, TransfersController],
  providers: [TicketsService, TransfersService],
  exports: [TicketsService],
})
export class TicketsModule {}
