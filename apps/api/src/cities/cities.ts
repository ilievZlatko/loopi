/** The cities Loopi serves. Settings in the code: adding one also needs its feeds and tests. */
export enum CityId {
  Sofia = 'sofia',
  Plovdiv = 'plovdiv',
  Varna = 'varna',
  Burgas = 'burgas',
}

export interface Area {
  minLat: number;
  minLon: number;
  maxLat: number;
  maxLon: number;
}

export interface City {
  /** Also the feed id in OpenTripPlanner (deploy/otp/build-config.json), so ids start with it. */
  id: CityId;
  names: { bg: string; en: string; uk: string; de: string };
  /** The stops in the city's feed plus about 2 km, as the streets are cut (scripts/fetch-data.sh). */
  area: Area;
  /** Where the map opens: the city's middle. */
  center: { lat: number; lon: number };
  timeZone: string;
  /**
   * Whether a line's long name in the feed tells its two ends ("ЖП Гара - Елпром / …").
   * Sofia's look alike but often name other stops than the line runs between.
   */
  lineNameHasEnds: boolean;
  /**
   * Who the timetable comes from, as the feed itself names its publisher.
   * Check the wording against each licence before release (project-scope.md, section 2).
   */
  credit: { name: string; url: string };
}

const timeZone = 'Europe/Sofia';

/** In the order the app lists them: by size. */
export const CITIES: readonly City[] = [
  {
    id: CityId.Sofia,
    names: { bg: 'София', en: 'Sofia', uk: 'Софія', de: 'Sofia' },
    area: { minLat: 42.45, minLon: 23.05, maxLat: 42.88, maxLon: 23.63 },
    center: { lat: 42.6977, lon: 23.3219 },
    timeZone,
    lineNameHasEnds: false,
    credit: { name: 'Център за градска мобилност', url: 'https://www.sofiatraffic.bg/' },
  },
  {
    id: CityId.Plovdiv,
    names: { bg: 'Пловдив', en: 'Plovdiv', uk: 'Пловдив', de: 'Plowdiw' },
    area: { minLat: 42.07, minLon: 24.65, maxLat: 42.22, maxLon: 24.83 },
    center: { lat: 42.1437, lon: 24.7495 },
    timeZone,
    lineNameHasEnds: false,
    credit: { name: 'livetransport.eu', url: 'https://livetransport.eu' },
  },
  {
    id: CityId.Varna,
    names: { bg: 'Варна', en: 'Varna', uk: 'Варна', de: 'Warna' },
    area: { minLat: 43.1, minLon: 27.75, maxLat: 43.33, maxLon: 28.08 },
    center: { lat: 43.2049, lon: 27.9105 },
    timeZone,
    lineNameHasEnds: true,
    credit: { name: 'livetransport.eu', url: 'https://livetransport.eu' },
  },
  {
    id: CityId.Burgas,
    names: { bg: 'Бургас', en: 'Burgas', uk: 'Бургас', de: 'Burgas' },
    area: { minLat: 42.42, minLon: 27.34, maxLat: 42.65, maxLon: 27.56 },
    center: { lat: 42.4972, lon: 27.4703 },
    timeZone,
    lineNameHasEnds: false,
    credit: { name: 'TransitData', url: 'https://transitdata.eu' },
  },
];

const byId = new Map<string, City>(CITIES.map((c) => [c.id, c]));

export function city(id: CityId): City {
  return byId.get(id)!;
}

/** The city a line, stop or trip id belongs to: `varna:1000` is Varna's. Undefined for any other id. */
export function cityOfId(id: string): City | undefined {
  const colon = id.indexOf(':');
  return colon > 0 && colon < id.length - 1 ? byId.get(id.slice(0, colon)) : undefined;
}

/** The city a point is in, or undefined outside all of them. The areas don't overlap. */
export function cityAt(point: { lat: number; lon: number }): City | undefined {
  return CITIES.find(({ area: a }) => {
    return (
      point.lat >= a.minLat &&
      point.lat <= a.maxLat &&
      point.lon >= a.minLon &&
      point.lon <= a.maxLon
    );
  });
}

/** The city a point is in, or the one whose middle is nearest. */
export function nearestCity(point: { lat: number; lon: number }): City {
  const away = ({ center }: City) =>
    (center.lat - point.lat) ** 2 +
    ((center.lon - point.lon) * Math.cos((point.lat * Math.PI) / 180)) ** 2;
  return cityAt(point) ?? CITIES.reduce((a, b) => (away(b) < away(a) ? b : a));
}
