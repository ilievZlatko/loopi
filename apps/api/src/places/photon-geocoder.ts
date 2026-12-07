import { Locale } from '../users/user.dto';
import {
  type GeoPlace,
  type GeoPoint,
  Geocoder,
  GeocoderUnavailableError,
  SERVICE_AREA,
} from './geocoder';

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    osm_type?: string;
    osm_id?: number;
    name?: string;
    street?: string;
    housenumber?: string;
    locality?: string;
    district?: string;
    city?: string;
  };
}

/**
 * Photon (https://photon.komoot.io by default). Bulgarian isn't one of the
 * public server's languages, so Bulgarian asks for the local names (`default`)
 * and English for `en`. No personal data is sent: only the search text and,
 * to rank nearby places first, the point the rider searches from.
 */
export class PhotonGeocoder extends Geocoder {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs = 8_000,
  ) {
    super();
  }

  async search(text: string, locale: Locale, near?: GeoPoint): Promise<GeoPlace[]> {
    const a = SERVICE_AREA;
    const params = new URLSearchParams({
      q: text,
      limit: '8',
      lang: language(locale),
      bbox: [a.minLon, a.minLat, a.maxLon, a.maxLat].join(','),
    });
    if (near) {
      params.set('lat', near.lat.toFixed(4));
      params.set('lon', near.lon.toFixed(4));
    }
    return (await this.get('/api', params)).map(toPlace).filter((p) => p !== null);
  }

  async reverse(point: GeoPoint, locale: Locale): Promise<GeoPlace | null> {
    const params = new URLSearchParams({
      lat: point.lat.toFixed(5),
      lon: point.lon.toFixed(5),
      radius: '0.2',
      limit: '1',
      lang: language(locale),
    });
    const [first] = await this.get('/reverse', params);
    return first ? toPlace(first) : null;
  }

  private async get(path: string, params: URLSearchParams): Promise<PhotonFeature[]> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}?${params}`, {
        headers: { 'User-Agent': 'Loopi/0.1 (public transport app)' },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (cause) {
      throw new GeocoderUnavailableError('Photon did not answer', { cause });
    }
    if (!response.ok) throw new GeocoderUnavailableError(`Photon answered ${response.status}`);
    const body = (await response.json()) as { features?: PhotonFeature[] };
    return body.features ?? [];
  }
}

const language = (locale: Locale) => (locale === Locale.En ? 'en' : 'default');

export function toPlace(feature: PhotonFeature): GeoPlace | null {
  const p = feature.properties;
  const [lon, lat] = feature.geometry.coordinates;
  const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  const name = p.name ?? (street || undefined);
  if (!name) return null;
  const area = p.district ?? p.locality;
  const address = [p.name ? street : '', area, p.city]
    .filter((part): part is string => Boolean(part) && part !== name)
    .filter((part, i, all) => all.indexOf(part) === i)
    .join(', ');
  return { id: `${p.osm_type ?? '?'}:${p.osm_id ?? `${lat},${lon}`}`, name, address, lat, lon };
}
