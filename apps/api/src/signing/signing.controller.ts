import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { TicketKeysDto } from './signing.dto';
import { SigningService } from './signing.service';

@ApiTags('tickets')
@Controller('ticket-keys')
export class SigningController {
  constructor(private readonly signing: SigningService) {}

  /**
   * The public keys that sign ticket credentials, for the operator's
   * checking tools to cache and check QR codes offline (docs/ticket-qr.md).
   */
  @Get()
  async listTicketKeys(): Promise<TicketKeysDto> {
    const keys = await this.signing.publicKeys();
    return {
      keys: keys.map((k) => ({
        key_id: k.keyId,
        public_key: k.publicKey,
        created_at: k.createdAt,
      })),
    };
  }
}
