import { lineBounds, lineGeoJson, linePath } from '../line-map';

const stops = [
  { id: 'a', name: 'Railway Station', lat: 43.2, lon: 27.91, minutes: 0 },
  { id: 'b', name: 'Opera', lat: 43.205, lon: 27.92, minutes: 4 },
  { id: 'c', name: 'Republika', lat: 43.22, lon: 27.89, minutes: 8 },
];
// Google's example polyline: (38.5, -120.2), (40.7, -120.95), (43.252, -126.453).
const shape = '_p~iF~ps|U_ulLnnqC_mqNvxq`@';

describe('linePath', () => {
  it('follows the timetable’s shape', () => {
    expect(linePath({ shape, stops })).toEqual([
      [-120.2, 38.5],
      [-120.95, 40.7],
      [-126.453, 43.252],
    ]);
  });

  it('joins the stops when there is no shape', () => {
    expect(linePath({ shape: null, stops })).toEqual([
      [27.91, 43.2],
      [27.92, 43.205],
      [27.89, 43.22],
    ]);
  });
});

describe('lineGeoJson', () => {
  it('has the path and one point per stop, with its name', () => {
    const data = lineGeoJson({ shape: null, stops });
    expect(data.features.map((f) => f.properties.kind)).toEqual(['path', 'stop', 'stop', 'stop']);
    expect(data.features[2]).toMatchObject({
      properties: { kind: 'stop', id: 'b', name: 'Opera' },
      geometry: { type: 'Point', coordinates: [27.92, 43.205] },
    });
  });
});

describe('lineBounds', () => {
  it('surrounds every stop', () => {
    expect(lineBounds({ shape: null, stops })).toEqual([27.89, 43.2, 27.92, 43.22]);
  });

  it('is undefined for a direction with nothing to show', () => {
    expect(lineBounds({ shape: null, stops: [] })).toBeUndefined();
  });
});
