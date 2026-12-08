import { Module } from '@nestjs/common';

import { SigningController } from './signing.controller';
import { SigningService } from './signing.service';

/** The server's ticket signing key and the list of public keys. Owns `signing_keys`. */
@Module({
  controllers: [SigningController],
  providers: [SigningService],
  exports: [SigningService],
})
export class SigningModule {}
