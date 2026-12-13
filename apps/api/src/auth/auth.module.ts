import { Module } from '@nestjs/common';

import { CONFIG, type Config } from '../common/config';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthStore } from './auth.store';
import { HttpProfilePhotos, ProfilePhotos } from './profile-photos';
import {
  appleVerifier,
  googleVerifier,
  ID_TOKEN_VERIFIERS,
  type IdTokenVerifiers,
} from './id-token.verifier';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [
    AuthStore,
    AuthService,
    { provide: ProfilePhotos, useValue: new HttpProfilePhotos() },
    {
      // Google and Apple stay off until their client IDs are set.
      provide: ID_TOKEN_VERIFIERS,
      inject: [CONFIG],
      useFactory: (c: Config): IdTokenVerifiers => ({
        ...(c.LOOPI_GOOGLE_CLIENT_IDS.length
          ? { google: googleVerifier(c.LOOPI_GOOGLE_CLIENT_IDS) }
          : {}),
        ...(c.LOOPI_APPLE_CLIENT_IDS.length
          ? { apple: appleVerifier(c.LOOPI_APPLE_CLIENT_IDS) }
          : {}),
      }),
    },
  ],
})
export class AuthModule {}
