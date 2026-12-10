import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ErrorDto } from '../common/error.dto';
import { TicketsDto } from './tickets.dto';
import {
  ClaimPreviewDto,
  CreatedTransferDto,
  CreateTransferDto,
  TransfersDto,
} from './transfers.dto';
import { TransfersService } from './transfers.service';

const minute = 60_000;
const rateLimited = {
  type: ErrorDto,
  description: '`rate_limited`: try again after `Retry-After` seconds.',
  headers: { 'Retry-After': { description: 'Seconds to wait.', schema: { type: 'integer' } } },
};
const claimErrors =
  '`transfer_claimed`, `transfer_revoked` or `transfer_expired`; `own_transfer` when the rider shared it.';

/** Sharing ready tickets with friends by claim code, QR or link. */
@ApiTags('transfers')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard, ThrottlerGuard)
@ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in first.' })
@Controller('transfers')
export class TransfersController {
  constructor(private readonly transfers: TransfersService) {}

  /**
   * Share some of a purchase's ready tickets. They are held for a friend for
   * 24 hours; the answer carries the claim code, shown only this once.
   */
  @Post()
  @ApiNotFoundResponse({ type: ErrorDto, description: '`ticket_not_found`.' })
  @ApiConflictResponse({
    type: ErrorDto,
    description:
      '`ticket_not_shareable` (a week or month pass), `ticket_not_ready` (active or expired), or `not_enough_tickets`.',
  })
  async createTransfer(
    @CurrentUser() principal: Principal,
    @Body() body: CreateTransferDto,
  ): Promise<CreatedTransferDto> {
    return this.transfers.create(principal.userId, body.ticket_id, body.count);
  }

  /** The rider's shares still waiting to be claimed, newest first. */
  @Get()
  async listTransfers(@CurrentUser() principal: Principal): Promise<TransfersDto> {
    return { transfers: await this.transfers.listPending(principal.userId) };
  }

  /** What a claim code holds and who shared it, before claiming. */
  @Get(':code')
  @Throttle({ default: { limit: 20, ttl: minute } })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`transfer_not_found`.' })
  @ApiTooManyRequestsResponse(rateLimited)
  async getTransfer(
    @CurrentUser() principal: Principal,
    @Param('code') code: string,
  ): Promise<ClaimPreviewDto> {
    return this.transfers.preview(principal.userId, code);
  }

  /** Add the shared tickets to the rider's own. A code works once. */
  @Post(':code/claim')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: minute } })
  @ApiNotFoundResponse({ type: ErrorDto, description: '`transfer_not_found`.' })
  @ApiConflictResponse({ type: ErrorDto, description: claimErrors })
  @ApiTooManyRequestsResponse(rateLimited)
  async claimTransfer(
    @CurrentUser() principal: Principal,
    @Param('code') code: string,
  ): Promise<TicketsDto> {
    return { tickets: await this.transfers.claim(principal.userId, code) };
  }

  /** Take back a share nobody has claimed yet: its tickets come back to the rider. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNotFoundResponse({ type: ErrorDto, description: '`transfer_not_found`.' })
  @ApiConflictResponse({ type: ErrorDto, description: '`transfer_claimed`: too late.' })
  async revokeTransfer(
    @CurrentUser() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.transfers.revoke(principal.userId, id);
  }
}
