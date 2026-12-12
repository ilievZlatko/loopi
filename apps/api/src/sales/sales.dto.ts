import { IsBoolean, IsEnum, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';

import { TicketDto } from '../tickets/tickets.dto';
import { PaymentMethod } from './payments';

export class ProductDto {
  /** @example M30 */
  code: string;
  /** How long a ticket lasts once activated. @example 30 */
  duration_minutes: number;
  /** Price for one rider, in euro cents. @example 80 */
  price_cents: number;
  /** Can be bought for up to 8 riders. False for week and month passes. */
  group: boolean;
  /** Can be sent to a friend before it's activated. */
  shareable: boolean;
}

export class ProductsDto {
  /** In the shop's order: shortest first. */
  products: ProductDto[];
}

export class CreateOrderDto {
  /** @example M30 */
  @IsString()
  @MaxLength(16)
  product_code: string;

  /** 1 to 8; only 1 for a personal pass. */
  @IsInt()
  @Min(1)
  @Max(8)
  riders: number;

  /** Start the tickets' time now, or keep them ready for later. */
  @IsBoolean()
  activate_now: boolean;

  /** Test methods only until launch. */
  @IsEnum(PaymentMethod)
  payment_method: PaymentMethod;
}

export class OrderDto {
  id: string;
  /** For the receipt and support. @example LP-4F7K-2941 */
  number: string;
  product_code: string;
  riders: number;
  unit_price_cents: number;
  total_cents: number;
  activate_now: boolean;
  /** What paid, such as "Test card ·· 4242". */
  payment_label: string;
  created_at: Date;
  paid_at: Date;
}

export class CreatedOrderDto extends OrderDto {
  /** The tickets this order bought, one per rider. */
  tickets: TicketDto[];
}

export class OrdersDto {
  /** Paid orders, newest first. */
  orders: OrderDto[];
}

export class PaymentMethodDto {
  method: PaymentMethod;
  /** Card brand. @example visa */
  brand: string;
  /** @example 4242 */
  last4: string;
  /** MM/YY. @example 12/30 */
  expires: string;
  /** @example Test card ·· 4242 */
  label: string;
  /** Picked first at checkout. Exactly one method is the default. */
  default: boolean;
}

export class PaymentMethodsDto {
  /** Only test cards until launch. */
  methods: PaymentMethodDto[];
}

export class SetDefaultPaymentMethodDto {
  @IsEnum(PaymentMethod)
  method: PaymentMethod;
}
