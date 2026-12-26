import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';

import { cityOfId, nearestCity } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { favouriteLines, favouriteStops, savedPlaces, users } from '../database/schema';
import {
  type ChangeSavedDto,
  type PutSavedPlaceDto,
  type SavedDto,
  type SavedPlaceDto,
  SavedPlaceKind,
} from './saved.dto';

/** How many lines, stops and places a rider can keep: of each this many. */
export const MAX_SAVED = 200;

type Reader = Pick<Database, 'select'>;

/**
 * Owns `favourite_lines`, `favourite_stops` and `saved_places`: what the rider
 * saved, the same on every phone. Ids are not checked against the timetable: a
 * line or stop that leaves it is simply not shown.
 */
@Injectable()
export class SavedService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  list(userId: string): Promise<SavedDto> {
    return read(this.db, userId);
  }

  /**
   * Makes a phone's changes, all of them or none, and answers with everything
   * saved. Asking twice changes nothing more, so a phone that got no answer can
   * ask again.
   */
  async change(userId: string, change: ChangeSavedDto): Promise<SavedDto> {
    const addLines = checked(change.add_lines);
    const addStops = checked(change.add_stops);
    const { remove_lines = [], remove_stops = [], remove_places = [], put_places = [] } = change;
    const now = this.clock.now();
    // Those of one request keep their order.
    const at = (index: number) => new Date(now.getTime() + index);

    return this.db.transaction(async (tx) => {
      // Two phones of one rider take turns.
      const [user] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .for('update');
      if (!user) throw ApiError.unauthorized();

      if (remove_lines.length) {
        await tx
          .delete(favouriteLines)
          .where(
            and(eq(favouriteLines.userId, userId), inArray(favouriteLines.lineId, remove_lines)),
          );
      }
      if (remove_stops.length) {
        await tx
          .delete(favouriteStops)
          .where(
            and(eq(favouriteStops.userId, userId), inArray(favouriteStops.stopId, remove_stops)),
          );
      }
      if (remove_places.length) {
        await tx
          .delete(savedPlaces)
          .where(and(eq(savedPlaces.userId, userId), inArray(savedPlaces.id, remove_places)));
      }
      if (addLines.length) {
        await tx
          .insert(favouriteLines)
          .values(addLines.map((lineId, i) => ({ userId, lineId, createdAt: at(i) })))
          .onConflictDoNothing();
      }
      if (addStops.length) {
        await tx
          .insert(favouriteStops)
          .values(addStops.map((stopId, i) => ({ userId, stopId, createdAt: at(i) })))
          .onConflictDoNothing();
      }
      for (const [i, place] of put_places.entries()) await put(tx, userId, place, at(i));

      const saved = await read(tx, userId);
      for (const kind of [saved.lines, saved.stops, saved.places]) {
        if (kind.length > MAX_SAVED) {
          throw new ApiError(
            HttpStatus.CONFLICT,
            'too_many_saved',
            `At most ${MAX_SAVED} lines, stops and places each.`,
          );
        }
      }
      return saved;
    });
  }
}

async function put(
  tx: Pick<Database, 'insert' | 'delete'>,
  userId: string,
  place: PutSavedPlaceDto,
  now: Date,
): Promise<void> {
  if (place.kind !== SavedPlaceKind.Other) {
    await tx
      .delete(savedPlaces)
      .where(
        and(
          eq(savedPlaces.userId, userId),
          eq(savedPlaces.kind, place.kind),
          ne(savedPlaces.id, place.id),
        ),
      );
  }
  const values = {
    kind: place.kind,
    name: place.name,
    address: place.address ?? '',
    lat: place.lat,
    lon: place.lon,
    updatedAt: now,
  };
  await tx
    .insert(savedPlaces)
    .values({ ...values, id: place.id, userId, createdAt: now })
    .onConflictDoUpdate({ target: [savedPlaces.userId, savedPlaces.id], set: values });
}

async function read(db: Reader, userId: string): Promise<SavedDto> {
  const lines = await db
    .select({ id: favouriteLines.lineId })
    .from(favouriteLines)
    .where(eq(favouriteLines.userId, userId))
    .orderBy(asc(favouriteLines.createdAt), asc(favouriteLines.lineId));
  const stops = await db
    .select({ id: favouriteStops.stopId })
    .from(favouriteStops)
    .where(eq(favouriteStops.userId, userId))
    .orderBy(asc(favouriteStops.createdAt), asc(favouriteStops.stopId));
  const places = await db
    .select()
    .from(savedPlaces)
    .where(eq(savedPlaces.userId, userId))
    .orderBy(asc(savedPlaces.createdAt), asc(savedPlaces.id));
  return {
    lines: lines.map((r) => r.id),
    stops: stops.map((r) => r.id),
    places: places.map(toDto),
  };
}

function toDto(row: typeof savedPlaces.$inferSelect): SavedPlaceDto {
  return {
    id: row.id,
    kind: row.kind as SavedPlaceKind,
    name: row.name,
    address: row.address,
    lat: row.lat,
    lon: row.lon,
    city: nearestCity(row).id,
  };
}

/** Ids of a known city, each once. */
function checked(ids: string[] = []): string[] {
  if (ids.some((id) => !/^\S{1,200}$/.test(id) || !cityOfId(id))) throw ApiError.invalidRequest();
  return [...new Set(ids)];
}
