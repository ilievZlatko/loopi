import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import { useMemo } from 'react';

import { useTheme } from '@/design/theme';

import { tripLines, type LegPath } from './trip-progress';

/**
 * The trip being travelled (screen 11): the part behind the rider in grey,
 * the rest in its lines' colours with dotted walks, and a dot where they are.
 */
export function TripLines({ paths, distance }: { paths: LegPath[]; distance: number }) {
  const { colors } = useTheme();
  const data = useMemo(
    () => tripLines(paths, distance, colors.text),
    [paths, distance, colors.text],
  );
  return (
    <GeoJSONSource id="trip" data={data}>
      <Layer
        type="line"
        id="trip-done"
        filter={['==', ['get', 'part'], 'done']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.textMuted, 'line-width': 6, 'line-opacity': 0.7 }}
      />
      <Layer
        type="line"
        id="trip-walk"
        filter={['==', ['get', 'part'], 'walk']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.text, 'line-width': 4, 'line-dasharray': [0.1, 2] }}
      />
      <Layer
        type="line"
        id="trip-ride-casing"
        filter={['==', ['get', 'part'], 'ride']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.surface, 'line-width': 9 }}
      />
      <Layer
        type="line"
        id="trip-ride"
        filter={['==', ['get', 'part'], 'ride']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': ['get', 'color'], 'line-width': 6 }}
      />
      <Layer
        type="circle"
        id="trip-here"
        filter={['==', ['get', 'part'], 'here']}
        paint={{
          'circle-radius': 8,
          'circle-color': ['get', 'color'],
          'circle-stroke-color': colors.text,
          'circle-stroke-width': 3,
        }}
      />
    </GeoJSONSource>
  );
}
