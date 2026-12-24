/** Where a time comes from. Show it with a word and an icon, never by colour alone. */
export enum TimeStatus {
  /** From a vehicle that was heard from in the last 90 seconds. */
  Live = 'live',
  /**
   * Worked out, not seen: the city expects a delay but no vehicle runs the trip
   * yet, or the timetable has ended and the time is an earlier week's.
   */
  Estimated = 'estimated',
  /** The timetable's own time. */
  Scheduled = 'scheduled',
}

/** What live data there is right now. It can change at any moment. */
export enum LiveLevel {
  /** Vehicle positions and expected times. */
  Full = 'full',
  /** Only vehicle positions. */
  Positions = 'positions',
  /** Only the timetable. */
  None = 'none',
}
