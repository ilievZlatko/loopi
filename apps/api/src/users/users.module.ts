import { Module } from '@nestjs/common';

import { MeController } from './me.controller';
import { SavedPlacesController } from './saved-places.controller';
import { SavedPlacesService } from './saved-places.service';
import { UsersService } from './users.service';

@Module({
  controllers: [MeController, SavedPlacesController],
  providers: [UsersService, SavedPlacesService],
  exports: [UsersService],
})
export class UsersModule {}
