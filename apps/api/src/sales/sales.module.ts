import { Module } from '@nestjs/common';

import { TicketsModule } from '../tickets/tickets.module';
import { UsersModule } from '../users/users.module';
import { FakePaymentProvider, PaymentProvider } from './payments';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

/**
 * The shop: ticket types, orders, receipts and payment choices. Issues
 * tickets through the tickets module; reads the rider's email and language
 * through the users module.
 */
@Module({
  imports: [TicketsModule, UsersModule],
  controllers: [SalesController],
  providers: [SalesService, { provide: PaymentProvider, useClass: FakePaymentProvider }],
  exports: [SalesService],
})
export class SalesModule {}
