import { distinctPlaces, toPlace } from './photon-geocoder';

const feature = (properties: object, lon = 27.93, lat = 43.21) => ({
  geometry: { coordinates: [lon, lat] as [number, number] },
  properties,
});

describe('toPlace', () => {
  it('uses the name and puts the street, area and city in the address', () => {
    expect(
      toPlace(
        feature({
          osm_type: 'W',
          osm_id: 7,
          name: 'Морска градина',
          street: 'бул. Приморски',
          district: 'Приморски',
          city: 'Варна',
        }),
      ),
    ).toEqual({
      id: 'W:7',
      name: 'Морска градина',
      address: 'бул. Приморски, Приморски, Варна',
      lat: 43.21,
      lon: 27.93,
    });
  });

  it('names an address by its street and number', () => {
    const place = toPlace(
      feature({ osm_type: 'N', osm_id: 8, street: 'ул. Мир', housenumber: '2А', city: 'Варна' }),
    );
    expect(place).toMatchObject({ name: 'ул. Мир 2А', address: 'Варна' });
  });

  it('drops parts that repeat the name', () => {
    const place = toPlace(feature({ osm_type: 'R', osm_id: 9, name: 'Варна', city: 'Варна' }));
    expect(place).toMatchObject({ name: 'Варна', address: '' });
  });

  it('skips a place with nothing to call it', () => {
    expect(toPlace(feature({ osm_type: 'N', osm_id: 10, city: 'Варна' }))).toBeNull();
  });
});

describe('distinctPlaces', () => {
  it('keeps one of each street piece and drops empty ones', () => {
    const piece = (id: string, address: string) => ({
      id,
      name: 'Mir',
      address,
      lat: 43.2,
      lon: 27.9,
    });
    expect(
      distinctPlaces([
        piece('W:1', 'Levski'),
        piece('W:2', 'Levski'),
        null,
        piece('W:3', 'Sotira'),
      ]).map((p) => p.id),
    ).toEqual(['W:1', 'W:3']);
  });
});
