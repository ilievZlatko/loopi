import { CITY_ZOOM, initialView, mapStyleUrl, STREET_ZOOM, VARNA_CENTER } from '../map-view';

describe('map view', () => {
  it('opens on Varna without the rider’s location', () => {
    expect(initialView()).toEqual({ center: VARNA_CENTER, zoom: CITY_ZOOM });
  });

  it('opens on the rider when their location is known', () => {
    expect(initialView([27.92, 43.2])).toEqual({ center: [27.92, 43.2], zoom: STREET_ZOOM });
  });

  it('uses the dark map style in dark mode', () => {
    expect(mapStyleUrl('light')).toMatch(/positron$/);
    expect(mapStyleUrl('dark')).toMatch(/dark$/);
  });
});
