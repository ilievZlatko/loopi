/**
 * Requests a minute from one address, for each route.
 *
 * They only stop a runaway script. On mobile data hundreds of riders can share
 * one address, and each open app asks four times a minute, so a limit that fits
 * one rider would lock the others out. Sign-in has its own, much tighter ones.
 */
const perMinute = (limit: number) => ({ default: { limit, ttl: 60_000 } });

/** Every route without its own limit. */
export const DEFAULT_LIMIT = 600;
/** Place search, which asks as the rider types. */
export const PLACES_LIMIT = perMinute(300);
/** Uploading a photo: up to 512 KB each. */
export const PHOTO_LIMIT = perMinute(30);
/** A plan costs OpenTripPlanner the most: it makes about 50 a second. */
export const PLANNING_LIMIT = perMinute(120);
