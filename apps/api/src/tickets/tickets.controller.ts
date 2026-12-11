import {
  Body,
  Controller,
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
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { AccessTokenGuard, CurrentUser } from '../authn/access-token.guard';
import type { Principal } from '../authn/tokens.service';
import { ErrorDto } from '../common/error.dto';
import { ActivateTicketDto, CredentialDto, TicketsDto } from './tickets.dto';
import { TicketsService } from './tickets.service';

@ApiTags('tickets')
@ApiBearerAuth()
@UseGuards(AccessTokenGuard)
@ApiUnauthorizedResponse({ type: ErrorDto, description: '`unauthorized`: sign in first.' })
@Controller('tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  /** The rider's tickets: ready, active and expired, newest first. */
  @Get()
  async listTickets(@CurrentUser() principal: Principal): Promise<TicketsDto> {
    return { tickets: await this.tickets.listForOwner(principal.userId) };
  }

  /**
   * Start a ticket's time, and that of every ready ticket the rider holds
   * from the same purchase. While the rider's own ticket runs, another
   * starts only for a companion. Safe to retry: an active ticket stays as it
   * is. Answers with the purchase's tickets.
   */
  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiNotFoundResponse({ type: ErrorDto, description: '`ticket_not_found`.' })
  @ApiConflictResponse({
    type: ErrorDto,
    description:
      "`ticket_expired`, `ticket_shared` (waiting for a friend to claim it), or `ticket_already_active`: the rider's own ticket is still running; start this one when it ends, or for a companion.",
  })
  @ApiUnprocessableEntityResponse({
    type: ErrorDto,
    description: "`personal_ticket`: week and month passes can't be started for a companion.",
  })
  async activateTicket(
    @CurrentUser() principal: Principal,
    @Body() body: ActivateTicketDto,
  ): Promise<TicketsDto> {
    return {
      tickets: await this.tickets.activate(principal.userId, body.ticket_id, body.for_companion),
    };
  }

  /**
   * A signed credential for an active ticket and this rider's registered
   * phone, covering every ticket the rider holds from the same purchase.
   * The app builds its QR codes from it, offline.
   */
  @Get(':id/credential')
  @ApiNotFoundResponse({ type: ErrorDto, description: '`ticket_not_found`.' })
  @ApiConflictResponse({
    type: ErrorDto,
    description: '`ticket_not_active`, or `no_device`: register the phone with `PUT /me/device`.',
  })
  async getTicketCredential(
    @CurrentUser() principal: Principal,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<CredentialDto> {
    return this.tickets.credential(principal.userId, id);
  }
}
