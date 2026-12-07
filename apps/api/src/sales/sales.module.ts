import { Module } from '@nestjs/common';

import { TicketsModule } from '../tickets/tickets.module';
import { FakePaymentProvider, PaymentProvider } from './payments';
import { SalesController } from './sales.controller';
import { SalesService } from './sales.service';

/** The shop: ticket types, orders and payments. Issues tickets through the tickets module. */
@Module({
  imports: [TicketsModule],
  controllers: [SalesController],
  providers: [SalesService, { provide: PaymentProvider, useClass: FakePaymentProvider }],
  exports: [SalesService],
})
export class SalesModule {}
