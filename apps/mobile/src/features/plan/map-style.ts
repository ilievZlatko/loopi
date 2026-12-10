import type { StyleSpecification, SymbolLayerSpecification } from '@maplibre/maplibre-react-native';
import { readsCyrillic } from '@/core/locale';

/**
 * Loopi's own map style on OpenFreeMap's vector tiles (free, no key;
 * attribution shown on the map): only land, water, parks, roads and place
 * names, in the app's palette, so the routes drawn on top stand out.
 */

// A quiet grey map in light: light grey land with white streets and a soft
// edge, blue-grey water and quiet names. In dark, a night map: slate-blue
// land, streets as lighter bands, deep navy water and blue-grey names. The
// chartreuse stops and the routes stand out on both.
const schemes = {
  light: {
    land: '#ECECE9',
    water: '#D8DBE2',
    park: '#E2E4DD',
    majorRoad: '#FFFFFF',
    minorRoad: '#FAFAF8',
    roadEdge: '#DCDCD8',
    label: '#86868C',
    halo: '#ECECE9',
  },
  dark: {
    land: '#36455C',
    water: '#243149',
    park: '#33485A',
    majorRoad: '#4A5A72',
    minorRoad: '#475770',
    roadEdge: '#5D6D86',
    label: '#A7B2C3',
    halo: '#36455C',
  },
} as const;

const majorRoads = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const minorRoads = ['minor', 'service'];

/**
 * The place's name in the rider's language: Cyrillic for Bulgarian and Ukrainian, Latin
 * otherwise (`name_int` is transliterated where a place has no Latin name).
 */
type TextField = NonNullable<NonNullable<SymbolLayerSpecification['layout']>['text-field']>;

function nameField(language: string): TextField {
  return readsCyrillic(language)
    ? ['coalesce', ['get', 'name'], ['get', 'name:latin']]
    : ['coalesce', ['get', 'name_int'], ['get', 'name:latin'], ['get', 'name']];
}

/** Built once per language and appearance, so the map doesn't reload its style on every render. */
const cache = new Map<string, StyleSpecification>();

export function minimalMapStyle(language: string, scheme: string = 'light'): StyleSpecification {
  const lang = readsCyrillic(language) ? 'bg' : 'latin';
  const look = scheme === 'dark' ? 'dark' : 'light';
  const key = `${lang}-${look}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const c = schemes[look];
  const name = nameField(lang);
  const style: StyleSpecification = {
    version: 8,
    name: 'loopi',
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
    },
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': c.land } },
      {
        id: 'park',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'park',
        paint: { 'fill-color': c.park },
      },
      {
        id: 'water',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: { 'fill-color': c.water },
      },
      {
        id: 'road-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 13,
        filter: ['in', ['get', 'class'], ['literal', minorRoads]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.minorRoad,
          'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 13, 0.5, 18, 8],
        },
      },
      {
        id: 'road-major-edge',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', majorRoads]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.roadEdge,
          'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 10, 1, 18, 16],
        },
      },
      {
        id: 'road-major',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', majorRoads]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': c.majorRoad,
          'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 10, 0.5, 18, 13],
        },
      },
      {
        id: 'road-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        minzoom: 14,
        filter: ['in', ['get', 'class'], ['literal', majorRoads]],
        layout: {
          'symbol-placement': 'line',
          'text-field': name,
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.5 },
      },
      {
        id: 'place-name',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['city', 'town', 'suburb', 'quarter']]],
        layout: {
          'text-field': name,
          'text-font': ['Noto Sans Regular'],
          'text-size': ['match', ['get', 'class'], ['city', 'town'], 14, 11],
          'text-letter-spacing': 0.05,
        },
        paint: { 'text-color': c.label, 'text-halo-color': c.halo, 'text-halo-width': 1.5 },
      },
    ],
  };
  cache.set(key, style);
  return style;
}
