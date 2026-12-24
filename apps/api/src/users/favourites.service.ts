import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq } from 'drizzle-orm';

import { cityOfId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { favouriteLines, favouriteStops } from '../database/schema';
import type { FavouritesDto } from './favourites.dto';

/** How many lines, and how many stops, a rider can keep as favourites. */
export const MAX_FAVOURITES = 30;

/** A timetable id: `varna:TASRUD_2`, `varna:1000`. */
const ID = /^[\w.:-]{1,100}$/;

export type FavouriteKind = 'lines' | 'stops';

/**
 * Owns `favourite_lines` and `favourite_stops`. Ids are not checked against
 * the timetable: a line or stop that leaves it is simply not shown.
 */
@Injectable()
export class FavouritesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async list(userId: string): Promise<FavouritesDto> {
    const [lines, stops] = await Promise.all([
      this.db
        .select({ id: favouriteLines.lineId })
        .from(favouriteLines)
        .where(eq(favouriteLines.userId, userId))
        .orderBy(asc(favouriteLines.createdAt)),
      this.db
        .select({ id: favouriteStops.stopId })
        .from(favouriteStops)
        .where(eq(favouriteStops.userId, userId))
        .orderBy(asc(favouriteStops.createdAt)),
    ]);
    return { lines: lines.map((r) => r.id), stops: stops.map((r) => r.id) };
  }

  /** Adds a favourite; adding one that is already there changes nothing. */
  async add(userId: string, kind: FavouriteKind, id: string): Promise<FavouritesDto> {
    check(id);
    const now = this.clock.now();
    if (kind === 'lines') {
      const where = and(eq(favouriteLines.userId, userId), eq(favouriteLines.lineId, id));
      if (
        !(await this.db.select({ id: favouriteLines.lineId }).from(favouriteLines).where(where))
          .length
      ) {
        await this.belowLimit(userId, kind);
        await this.db
          .insert(favouriteLines)
          .values({ userId, lineId: id, createdAt: now })
          .onConflictDoNothing();
      }
    } else {
      const where = and(eq(favouriteStops.userId, userId), eq(favouriteStops.stopId, id));
      if (
        !(await this.db.select({ id: favouriteStops.stopId }).from(favouriteStops).where(where))
          .length
      ) {
        await this.belowLimit(userId, kind);
        await this.db
          .insert(favouriteStops)
          .values({ userId, stopId: id, createdAt: now })
          .onConflictDoNothing();
      }
    }
    return this.list(userId);
  }

  /** Removes a favourite; removing one that isn't there changes nothing. */
  async remove(userId: string, kind: FavouriteKind, id: string): Promise<FavouritesDto> {
    check(id);
    if (kind === 'lines') {
      await this.db
        .delete(favouriteLines)
        .where(and(eq(favouriteLines.userId, userId), eq(favouriteLines.lineId, id)));
    } else {
      await this.db
        .delete(favouriteStops)
        .where(and(eq(favouriteStops.userId, userId), eq(favouriteStops.stopId, id)));
    }
    return this.list(userId);
  }

  private async belowLimit(userId: string, kind: FavouriteKind): Promise<void> {
    const table = kind === 'lines' ? favouriteLines : favouriteStops;
    const [{ n } = { n: 0 }] = await this.db
      .select({ n: count() })
      .from(table)
      .where(eq(table.userId, userId));
    if (n >= MAX_FAVOURITES) {
      throw new ApiError(
        HttpStatus.CONFLICT,
        'too_many_favourites',
        `At most ${MAX_FAVOURITES} favourite ${kind}.`,
      );
    }
  }
}

function check(id: string): void {
  if (!ID.test(id) || !cityOfId(id)) throw ApiError.invalidRequest();
}
