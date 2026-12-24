import { IsLatitude, IsLongitude } from 'class-validator';

export class PointDto {
  /** @example 43.2045 */
  @IsLatitude()
  lat: number;

  /** @example 27.91 */
  @IsLongitude()
  lon: number;
}
