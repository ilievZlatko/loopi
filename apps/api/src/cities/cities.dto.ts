import { CityId } from './cities';

/** A city's name in every language the app speaks. */
export class CityNamesDto {
  /** @example Варна */
  bg: string;
  /** @example Varna */
  en: string;
  /** @example Варна */
  uk: string;
  /** @example Warna */
  de: string;
}

export class CityAreaDto {
  /** @example 43.1 */
  min_lat: number;
  /** @example 27.75 */
  min_lon: number;
  /** @example 43.33 */
  max_lat: number;
  /** @example 28.08 */
  max_lon: number;
}

export class CityCenterDto {
  /** @example 43.2049 */
  lat: number;
  /** @example 27.9105 */
  lon: number;
}

/** The days a city's timetable covers, both included, in the city's own time. */
export class CityTimetableDto {
  /** @example 2026-08-13 */
  first_day: string;
  /** After this day, times are estimated from the timetable's last week. @example 2026-12-31 */
  last_day: string;
}

export class CityCreditDto {
  /** Who the timetable comes from. Show it with the link in Settings. */
  name: string;
  /** @example https://transitdata.eu */
  url: string;
}

export class CityDto {
  /** Every line and stop id in the city starts with it: `varna:1000`. */
  id: CityId;
  names: CityNamesDto;
  /** Where Loopi works in this city. */
  area: CityAreaDto;
  /** Where the map opens without the rider's position. */
  center: CityCenterDto;
  /** @example Europe/Sofia */
  time_zone: string;
  /** Null when the timetable service can't be reached right now. */
  timetable: CityTimetableDto | null;
  /** Whether any of its lines has live times or positions right now. */
  live: boolean;
  credit: CityCreditDto;
}

export class CitiesDto {
  /** The largest first. */
  cities: CityDto[];
}
