import {
  GeoJSONSource,
  Images,
  Layer,
  type SymbolLayerSpecification,
} from '@maplibre/maplibre-react-native';
import { BusIcon } from 'phosphor-react-native';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { useStops } from './queries';
import { STOP_NAMES_MIN_ZOOM, STOPS_MIN_ZOOM, stopsGeoJson } from './stops';

// The map needs a picture for its pins; `stop-pin.svg` beside it is the source.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const stopPin = require('../../../assets/map/stop-pin.png') as number;

type Size = NonNullable<NonNullable<SymbolLayerSpecification['layout']>['icon-size']>;

/** Grows with the zoom: small at street level, full size close up. */
const pinSize = (): Size => [
  'interpolate',
  ['linear'],
  ['zoom'],
  STOPS_MIN_ZOOM,
  0.7,
  16,
  1,
  18,
  1.15,
];

/** Drawn from `assets/map/stop-pin.svg` (30 by 42): the pin's tip dot sits 3.5 above its foot. */
const PIN_DOT_OFFSET = 3.5;

/**
 * The bus and trolleybus stops on the map, as pins in the style of a workout
 * map's: a chartreuse drop holding the Loopi bus, over a dot on the stop, with
 * the stop's name once zoomed in. Drawn by the map itself, so hundreds stay
 * smooth; where pins would overlap the map shows fewer until you zoom in.
 * Nothing shows until the list has loaded, or when it can't. Tapping a pin
 * calls `onPress` with the stop's ID.
 */
export function StopMarkers({ onPress }: { onPress?: (stopId: string) => void }) {
  const { colors } = useTheme();
  const stops = useStops();
  const data = useMemo(() => stopsGeoJson(stops.data ?? []), [stops.data]);
  if (!stops.data?.length) return null;
  return (
    <>
      <Images images={{ 'stop-pin': stopPin }} />
      <GeoJSONSource
        id="stops"
        data={data}
        onPress={(event) => {
          const id = event.nativeEvent.features[0]?.properties?.id;
          if (typeof id !== 'string' || !onPress) return;
          // The map's own press clears the stop: keep this one to the pin.
          event.stopPropagation();
          onPress(id);
        }}
      >
        <Layer
          type="symbol"
          id="stops-pin"
          minzoom={STOPS_MIN_ZOOM}
          layout={{
            'icon-image': 'stop-pin',
            'icon-size': pinSize(),
            'icon-anchor': 'bottom',
            'icon-offset': [0, PIN_DOT_OFFSET],
            // A list, not a number: MapLibre on Android only reads padding as one.
            'icon-padding': [1],
            'text-field': ['step', ['zoom'], '', STOP_NAMES_MIN_ZOOM, ['get', 'name']],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-anchor': 'top',
            'text-offset': [0, 0.6],
            'text-optional': true,
          }}
          paint={{
            'text-color': colors.text,
            'text-halo-color': colors.bg,
            'text-halo-width': 1.5,
          }}
        />
      </GeoJSONSource>
    </>
  );
}

/** The tapped stop's label: a chartreuse chip with the bus and its name, over its pin. */
export function SelectedStop({ name }: { name: string }) {
  const { colors, shadow } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={name}
      className="mb-9 flex-row items-center rounded-full bg-accent px-3 py-1.5"
      style={[shadow, { gap: 6 }]}
    >
      <BusIcon size={16} weight="fill" color={colors.onAccent} />
      <Text weight="extrabold" className="text-[14px] text-on-accent">
        {name}
      </Text>
    </View>
  );
}
