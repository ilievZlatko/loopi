import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native';
import type { Journey } from '@loopi/api-client';
import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/design/theme';

import { drawUpTo, journeyLines } from './journeys';

/** How long the selected route takes to draw (motion table: up to 600 ms). */
const DRAW_MS = 600;

/** 0 to 1 over DRAW_MS each time `key` changes; 1 at once with reduce motion. */
function useDrawProgress(key: string): number {
  const reduceMotion = useReducedMotion();
  const [drawn, setDrawn] = useState({ key: '', progress: 1 });
  useEffect(() => {
    if (reduceMotion) return;
    const start = Date.now();
    let frame = requestAnimationFrame(function step() {
      const t = Math.min(1, (Date.now() - start) / DRAW_MS);
      // Ease out: quick at first, settling at the end.
      setDrawn({ key, progress: 1 - (1 - t) ** 3 });
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [key, reduceMotion]);
  if (reduceMotion) return 1;
  return drawn.key === key ? drawn.progress : 0;
}

/**
 * Every route on the map (screen 9): the selected one in its lines' colours
 * with dotted walks, drawing along the map when it changes, the others faint
 * underneath.
 */
export function RouteLines({ journeys, selected }: { journeys: Journey[]; selected: number }) {
  const { colors } = useTheme();
  const lines = useMemo(
    () => journeyLines(journeys, selected, colors.textMuted),
    [journeys, selected, colors.textMuted],
  );
  const shown = journeys[selected];
  const progress = useDrawProgress(
    shown ? `${selected}-${shown.departure_time}-${shown.arrival_time}` : '',
  );
  const data = useMemo(() => drawUpTo(lines, progress), [lines, progress]);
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
