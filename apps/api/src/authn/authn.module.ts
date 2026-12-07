import { Global, Module } from '@nestjs/common';

import { AccessTokenGuard } from './access-token.guard';
import { AuthKeys, TokensService } from './tokens.service';

/** Access tokens: issued by the auth module, checked by every module. */
@Global()
@Module({
  providers: [AuthKeys, TokensService, AccessTokenGuard],
  exports: [AuthKeys, TokensService, AccessTokenGuard],
})
export class AuthnModule {}
