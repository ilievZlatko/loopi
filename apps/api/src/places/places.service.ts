import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { city, cityAt, type CityId } from '../cities/cities';
import { ApiError } from '../common/api-error';
import { Clock } from '../common/clock';
import { Locale } from '../users/user.dto';
import { type GeoPlace, type GeoPoint, Geocoder, GeocoderUnavailableError } from './geocoder';

const CACHE_TTL_MS = 24 * 60 * 60_000;
const CACHE_MAX = 2_000;
/** Calls to the geocoder per second, for the whole API: the public Photon is fair use only. */
const OUTBOUND_PER_SECOND = 4;

/**
 * Place search and reverse lookup, cached and kept under the geocoder's
 * fair-use limit. Points are rounded before they leave the server or become
 * a cache key: about 1 km for search bias, about 10 m for a reverse lookup.
 */
@Injectable()
export class PlacesService {
  private readonly logger = new Logger('Places');
  private readonly cache = new Map<string, { value: unknown; at: number }>();
  private recentCalls: number[] = [];

  constructor(
    private readonly geocoder: Geocoder,
    private readonly clock: Clock,
  ) {}

  /** Places in one city. A point outside it, such as a rider planning ahead, doesn't rank them. */
  search(
    text: string,
    cityId: CityId,
    locale: Locale = Locale.Bg,
    near?: GeoPoint,
  ): Promise<GeoPlace[]> {
    const bias = near && cityAt(near)?.id === cityId ? round(near, 2) : undefined;
    const key = `s|${cityId}|${locale}|${text.toLocaleLowerCase('bg')}|${bias ? `${bias.lat},${bias.lon}` : ''}`;
    return this.cached(key, () => this.geocoder.search(text, locale, city(cityId).area, bias));
  }

  async reverse(point: GeoPoint, locale: Locale = Locale.Bg): Promise<GeoPlace> {
    if (!cityAt(point)) {
      throw new ApiError(
        HttpStatus.UNPROCESSABLE_ENTITY,
        'outside_service_area',
        'The point is outside the cities Loopi serves.',
      );
    }
    const p = round(point, 4);
    const place = await this.cached(`r|${locale}|${p.lat},${p.lon}`, () =>
      this.geocoder.reverse(p, locale),
    );
    if (!place) {
      throw new ApiError(
        HttpStatus.NOT_FOUND,
        'place_not_found',
        'No named place close to this point.',
      );
    }
    return place;
  }

  private async cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const now = this.clock.now().getTime();
    const hit = this.cache.get(key);
    if (hit && now - hit.at < CACHE_TTL_MS) return hit.value as T;

    this.recentCalls = this.recentCalls.filter((t) => now - t < 1_000);
    if (this.recentCalls.length >= OUTBOUND_PER_SECOND) throw ApiError.rateLimited(1);
    this.recentCalls.push(now);

    let value: T;
    try {
      value = await load();
    } catch (error) {
      if (!(error instanceof GeocoderUnavailableError)) throw error;
      this.logger.warn(error.message);
      throw new ApiError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'geocoder_unavailable',
        'Place search is not available right now.',
      );
    }
    // Oldest out first: a Map keeps insertion order.
    this.cache.delete(key);
    this.cache.set(key, { value, at: now });
    if (this.cache.size > CACHE_MAX) this.cache.delete(this.cache.keys().next().value!);
    return value;
  }
}

function round(p: GeoPoint, digits: number): GeoPoint {
  const f = 10 ** digits;
  return { lat: Math.round(p.lat * f) / f, lon: Math.round(p.lon * f) / f };
}
