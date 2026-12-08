import { minimalMapStyle } from '../map-style';
import { CITY_ZOOM, initialView, STREET_ZOOM, VARNA_CENTER } from '../map-view';

describe('map view', () => {
  it('opens on Varna without the rider’s location', () => {
    expect(initialView()).toEqual({ center: VARNA_CENTER, zoom: CITY_ZOOM });
  });

  it('opens on the rider when their location is known', () => {
    expect(initialView([27.92, 43.2])).toEqual({ center: [27.92, 43.2], zoom: STREET_ZOOM });
  });

  it('draws the land light grey, and slate blue in dark', () => {
    const land = (scheme: 'light' | 'dark') =>
      minimalMapStyle('en', scheme).layers.find((l) => l.id === 'land');
    expect(land('light')).toMatchObject({ paint: { 'background-color': '#ECECE9' } });
    expect(land('dark')).toMatchObject({ paint: { 'background-color': '#36455C' } });
  });

  it('names places in Cyrillic for Bulgarian and in Latin otherwise', () => {
    const field = (language: string) =>
      JSON.stringify(minimalMapStyle(language).layers.find((l) => l.id === 'place-name'));
    expect(field('bg')).toContain('"coalesce",["get","name"]');
    expect(field('en')).toContain('"coalesce",["get","name_int"]');
  });

  it('builds each style once, so the map keeps it across renders', () => {
    expect(minimalMapStyle('en')).toBe(minimalMapStyle('en-GB'));
  });
});
