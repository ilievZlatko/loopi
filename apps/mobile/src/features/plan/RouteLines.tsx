import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type { Journey } from '@loopi/api-client';
import { useMemo } from 'react';

import { useTheme } from '@/design/theme';

import { journeyLines } from './journeys';

/**
 * Every route on the map (screen 9): the selected one in its lines' colours
 * with dotted walks, the others faint underneath.
 */
export function RouteLines({ journeys, selected }: { journeys: Journey[]; selected: number }) {
  const { colors } = useTheme();
  const data = useMemo(
    () => journeyLines(journeys, selected, colors.textMuted),
    [journeys, selected, colors.textMuted],
  );
  if (journeys.length === 0) return null;
  return (
    <GeoJSONSource id="routes" data={data}>
      <Layer
        type="line"
        id="routes-other"
        filter={['==', ['get', 'selected'], false]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.textMuted, 'line-width': 4, 'line-opacity': 0.35 }}
      />
      <Layer
        type="line"
        id="routes-walk"
        filter={['all', ['==', ['get', 'selected'], true], ['==', ['get', 'walk'], true]]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.text, 'line-width': 4, 'line-dasharray': [0.1, 2] }}
      />
      <Layer
        type="line"
        id="routes-ride-casing"
        filter={['all', ['==', ['get', 'selected'], true], ['==', ['get', 'walk'], false]]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.surface, 'line-width': 9 }}
      />
      <Layer
        type="line"
        id="routes-ride"
        filter={['all', ['==', ['get', 'selected'], true], ['==', ['get', 'walk'], false]]}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': ['get', 'color'], 'line-width': 6 }}
      />
    </GeoJSONSource>
  );
}
