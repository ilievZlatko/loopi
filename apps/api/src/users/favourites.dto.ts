/** The rider's favourite lines and stops, oldest first. */
export class FavouritesDto {
  /**
   * Line ids, as `GET /lines` gives them.
   * @example ["varna:TASRUD_2"]
   */
  lines: string[];
  /**
   * Stop ids, as `GET /stops` gives them.
   * @example ["varna:1000"]
   */
  stops: string[];
}
