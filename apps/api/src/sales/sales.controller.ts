import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiPaymentRequiredResponse,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ApiError } from '../common/api-error';
import { ErrorDto } from '../common/error.dto';
import { CreatedOrderDto, CreateOrderDto, OrdersDto, ProductsDto } from './sales.dto';
import { SalesService } from './sales.service';

const KEY = /^[A-Za-z0-9_-]{8,128}$/;

@ApiTags('sales')
@Controller()
export class SalesController {
  constructor(private readonly sales: SalesService) {}

  /** The ticket types and their prices. No sign-in needed. */
  @Get('products')
  async listProducts(): Promise<ProductsDto> {
    return { products: await this.sales.products() };
  }

  /**
   * Buy tickets: one per rider, paid at once. Send a new `Idempotency-Key`
   * for each purchase and the same one when retrying it.
   */
  @Post('orders')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description: '8 to 128 letters, digits, - or _. A retry with the same key never pays twice.',
  })
  @ApiBadRequestResponse({ type: ErrorDto, description: '`invalid_request`: a bad field or key.' })
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in first.' })
  @ApiPaymentRequiredResponse({
    type: ErrorDto,
    description: '`payment_declined`: nothing was charged. Retry with a new key.',
  })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`product_not_found`.' })
  @ApiConflictResponse({
    type: ErrorDto,
    description: '`order_in_progress`: the first try with this key is still running.',
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description:
      '`personal_ticket` (more than 1 rider on a pass) or `idempotency_key_reused` (the key bought something else).',
  })
  createOrder(
    @CurrentUser() principal: Principal,
    @Body() body: CreateOrderDto,
    @Headers('idempotency-key') key: string | undefined,
  ): Promise<CreatedOrderDto> {
    if (!key || !KEY.test(key)) throw ApiError.invalidRequest('Send an Idempotency-Key header.');
    return this.sales.createOrder(principal.userId, body, key);
  }

  /** The rider's purchases, newest first. */
  @Get('orders')
  @UseGuards(AccessTokenGuard)
  @ApiBearerAuth()
  @ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in first.' })
  async listOrders(@CurrentUser() principal: Principal): Promise<OrdersDto> {
    return { orders: await this.sales.ordersFor(principal.userId) };
  }
}
