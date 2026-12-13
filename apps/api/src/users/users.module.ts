import { Module } from '@nestjs/common';

import { FavouritesController } from './favourites.controller';
import { FavouritesService } from './favourites.service';
import { MeController } from './me.controller';
import { SavedPlacesController } from './saved-places.controller';
import { SavedPlacesService } from './saved-places.service';
import { UsersService } from './users.service';

@Module({
  controllers: [MeController, SavedPlacesController, FavouritesController],
  providers: [UsersService, SavedPlacesService, FavouritesService],
  exports: [UsersService],
})
export class UsersModule {}
