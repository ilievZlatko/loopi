import type { SavedPlace } from '@loopi/api-client';
import type { TFunction } from 'i18next';

import { asPlace, freeKinds, parseSavedPlaces, placeTitle } from '../kinds';

const t = ((key: string) => `t:${key}`) as unknown as TFunction;
const place = (id: string, kind: SavedPlace['kind'], name = 'Mine'): SavedPlace => ({
  id,
  kind,
  name,
  address: 'Levski',
  lat: 43.2,
  lon: 27.9,
});

describe('saved place kinds', () => {
  it('shows the app’s word for home, school and gym, and the rider’s label otherwise', () => {
    expect(placeTitle(place('1', 'home', 'Casa'), t)).toBe('t:places.kinds.home');
    expect(placeTitle(place('2', 'other', 'Grandma'), t)).toBe('Grandma');
  });

  it('offers home, school and gym once, and other always', () => {
    const saved = [place('1', 'home'), place('2', 'other')];
    expect(freeKinds(saved)).toEqual(['school', 'gym', 'other']);
    // A place keeps its own kind while it is edited.
    expect(freeKinds(saved, '1')).toEqual(['home', 'school', 'gym', 'other']);
  });

  it('turns a saved place into a trip endpoint', () => {
    expect(asPlace(place('9', 'gym'), t)).toEqual({
      id: 'saved:9',
      name: 't:places.kinds.gym',
      address: 'Levski',
      lat: 43.2,
      lon: 27.9,
    });
  });

  it('reads the kept list and ignores anything else', () => {
    const good = place('1', 'school');
    expect(parseSavedPlaces(JSON.stringify([good, { ...good, kind: 'work' }, 'x']))).toEqual([
      good,
    ]);
    expect(parseSavedPlaces('{nope')).toEqual([]);
    expect(parseSavedPlaces(null)).toEqual([]);
  });
});
