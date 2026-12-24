import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { and, asc, count, eq, sql } from 'drizzle-orm';

import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { DATABASE, type Database } from '../database/database';
import { savedPlaces } from '../database/schema';
import {
  type CreateSavedPlaceDto,
  SavedPlaceKind,
  type SavedPlaceDto,
  type UpdateSavedPlaceDto,
} from './saved-places.dto';

/** How many places a rider can save. */
export const MAX_SAVED_PLACES = 20;

type SavedPlace = typeof savedPlaces.$inferSelect;

const notFound = () =>
  new ApiError(HttpStatus.NOT_FOUND, 'place_not_found', 'No such saved place.');
const kindTaken = () =>
  new ApiError(
    HttpStatus.CONFLICT,
    'place_kind_taken',
    'That kind of place is already saved. Change the saved one instead.',
  );

/** Home, work, school and gym first, then the rider's own places, oldest first. */
const kindOrder = sql`case ${savedPlaces.kind} when 'home' then 0 when 'work' then 1 when 'school' then 2 when 'gym' then 3 else 4 end`;

/** Owns `saved_places`: the rider's shortcuts. */
@Injectable()
export class SavedPlacesService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    private readonly clock: Clock,
  ) {}

  async list(userId: string): Promise<SavedPlaceDto[]> {
    const rows = await this.db
      .select()
      .from(savedPlaces)
      .where(eq(savedPlaces.userId, userId))
      .orderBy(kindOrder, asc(savedPlaces.createdAt));
    return rows.map(toDto);
  }

  async create(userId: string, place: CreateSavedPlaceDto): Promise<SavedPlaceDto> {
    const [{ n } = { n: 0 }] = await this.db
      .select({ n: count() })
      .from(savedPlaces)
      .where(eq(savedPlaces.userId, userId));
    if (n >= MAX_SAVED_PLACES) {
      throw new ApiError(
        HttpStatus.CONFLICT,
        'too_many_places',
        `At most ${MAX_SAVED_PLACES} saved places.`,
      );
    }
    const now = this.clock.now();
    try {
      const [row] = await this.db
        .insert(savedPlaces)
        .values({
          userId,
          kind: place.kind,
          name: place.name,
          address: place.address ?? '',
          lat: place.lat,
          lon: place.lon,
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      return toDto(row!);
    } catch (error) {
      if (isUniqueViolation(error)) throw kindTaken();
      throw error;
    }
  }

  async update(userId: string, id: string, change: UpdateSavedPlaceDto): Promise<SavedPlaceDto> {
    const set: Partial<typeof savedPlaces.$inferInsert> = { updatedAt: this.clock.now() };
    if (change.kind !== undefined) set.kind = change.kind;
    if (change.name !== undefined) set.name = change.name;
    if (change.address !== undefined) set.address = change.address;
    if (change.lat !== undefined) set.lat = change.lat;
    if (change.lon !== undefined) set.lon = change.lon;
    try {
      const [row] = await this.db
        .update(savedPlaces)
        .set(set)
        .where(and(eq(savedPlaces.id, id), eq(savedPlaces.userId, userId)))
        .returning();
      if (!row) throw notFound();
      return toDto(row);
    } catch (error) {
      if (isUniqueViolation(error)) throw kindTaken();
      throw error;
    }
  }

  async delete(userId: string, id: string): Promise<void> {
    const deleted = await this.db
      .delete(savedPlaces)
      .where(and(eq(savedPlaces.id, id), eq(savedPlaces.userId, userId)))
      .returning({ id: savedPlaces.id });
    if (deleted.length === 0) throw notFound();
  }
}

function toDto(row: SavedPlace): SavedPlaceDto {
  return {
    id: row.id,
    kind: row.kind as SavedPlaceKind,
    name: row.name,
    address: row.address,
    lat: row.lat,
    lon: row.lon,
  };
}

function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  while (current && typeof current === 'object') {
    if ((current as { code?: unknown }).code === '23505') return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}
