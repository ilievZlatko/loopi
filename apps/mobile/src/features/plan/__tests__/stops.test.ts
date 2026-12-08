import { stopsGeoJson } from '../stops';

describe('stops on the map', () => {
  it('turns stops into points, longitude first, with their names', () => {
    const geo = stopsGeoJson([{ id: '1:1000', name: 'Девня', lat: 43.24562, lon: 27.85674 }]);
    expect(geo.features).toEqual([
      {
        type: 'Feature',
        id: '1:1000',
        geometry: { type: 'Point', coordinates: [27.85674, 43.24562] },
        properties: { id: '1:1000', name: 'Девня' },
      },
    ]);
  });

  it('draws nothing for no stops', () => {
    expect(stopsGeoJson([]).features).toEqual([]);
  });
});
