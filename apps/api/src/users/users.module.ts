import { Module } from '@nestjs/common';

import { MeController } from './me.controller';
import { SavedController } from './saved.controller';
import { SavedService } from './saved.service';
import { UsersService } from './users.service';

@Module({
  controllers: [MeController, SavedController],
  providers: [UsersService, SavedService],
  exports: [UsersService],
})
export class UsersModule {}
