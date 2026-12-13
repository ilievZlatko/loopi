import { GeoJSONSource, Images, Layer } from '@maplibre/maplibre-react-native';
import { ArrowsClockwiseIcon, XIcon } from 'phosphor-react-native';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { FrostedSurface } from '@/design/components/Frosted';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import type { LineDetail, LineDirection, ScheduledVehicle } from '@/features/schedule/timetable';

import { LineNumberBadge } from './LineBadge';
import { lineColor } from './line-colors';
import { lineGeoJson, vehiclesGeoJson } from './line-map';
import { STOP_NAMES_MIN_ZOOM } from './stops';

/**
 * One line direction on the map (screen 14, "Show on map"): its path in the
 * line's colour over a light casing, and its stops as rings on it, named once
 * zoomed in. Tapping a stop calls `onStop` with its ID.
 */
export function LineRoute({
  detail,
  direction,
  onStop,
}: {
  detail: LineDetail;
  direction: LineDirection;
  onStop: (stopId: string) => void;
}) {
  const { colors } = useTheme();
  const data = useMemo(() => lineGeoJson(direction), [direction]);
  const color = lineColor(detail.line.color).color;
  return (
    <GeoJSONSource
      id="line-route"
      data={data}
      onPress={(event) => {
        const id = event.nativeEvent.features.find((f) => f.properties?.kind === 'stop')?.properties
          ?.id;
        if (typeof id !== 'string') return;
        // The map's own press clears the stop: keep this one to the ring.
        event.stopPropagation();
        onStop(id);
      }}
    >
      <Layer
        type="line"
        id="line-route-casing"
        filter={['==', ['get', 'kind'], 'path']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': colors.surface, 'line-width': 9 }}
      />
      <Layer
        type="line"
        id="line-route-path"
        filter={['==', ['get', 'kind'], 'path']}
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': color, 'line-width': 6 }}
      />
      <Layer
        type="circle"
        id="line-route-stops"
        filter={['==', ['get', 'kind'], 'stop']}
        paint={{
          'circle-radius': 6,
          'circle-color': colors.surface,
          'circle-stroke-color': color,
          'circle-stroke-width': 3,
        }}
      />
      <Layer
        type="symbol"
        id="line-route-names"
        filter={['==', ['get', 'kind'], 'stop']}
        minzoom={STOP_NAMES_MIN_ZOOM - 1}
        layout={{
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
          'text-anchor': 'top',
          'text-offset': [0, 0.9],
          'text-optional': true,
        }}
        paint={{
          'text-color': colors.text,
          'text-halo-color': colors.bg,
          'text-halo-width': 1.5,
        }}
      />
    </GeoJSONSource>
  );
}

// Bus markers: a chartreuse disc with an ink ring and an arrow pointing north,
// turned to the bus's heading; without one, a dot. Drawn at 30 by 30 points.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const busHeading = require('../../../assets/map/bus-heading.png') as number;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const busStill = require('../../../assets/map/bus-still.png') as number;

/**
 * Where the line's buses should be by the timetable: chartreuse discs, far
 * lighter than the line and its stops so they stand apart without colour,
 * with an arrow turned the way each bus is heading. The arrow follows the
 * map when it's rotated. They move as the positions refresh.
 */
export function LineVehicles({ vehicles }: { vehicles: ScheduledVehicle[] }) {
  const data = useMemo(() => vehiclesGeoJson(vehicles), [vehicles]);
  return (
    <>
      <Images images={{ 'bus-heading': busHeading, 'bus-still': busStill }} />
      <GeoJSONSource id="line-vehicles" data={data}>
        <Layer
          type="symbol"
          id="line-vehicles-markers"
          layout={{
            'icon-image': ['case', ['>=', ['get', 'heading'], 0], 'bus-heading', 'bus-still'],
            'icon-rotate': ['max', ['get', 'heading'], 0],
            'icon-rotation-alignment': 'map',
            'icon-size': 0.85,
            // Always shown, over the stops and their names.
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          }}
        />
      </GeoJSONSource>
    </>
  );
}

/**
 * The card over the map while a line is shown: its badge, which way it goes
 * and how many stops, and a button to close it. While the line loads it says
 * so; when it can't load, why, with a retry.
 */
export function LineMapCard({
  detail,
  direction,
  loading,
  error,
  onRetry,
  onClose,
  running,
}: {
  detail?: LineDetail;
  direction?: LineDirection;
  /** How many buses run this way now by the timetable, once known. */
  running?: number;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors, glassControl } = useTheme();
  const offline = error instanceof ApiException && error.code === 'offline';
  const round = 'h-10 w-10 items-center justify-center rounded-full';
  return (
    <FrostedSurface
      radius={999}
      className="flex-1 flex-row items-center py-1.5 pl-1.5 pr-3"
      style={{ gap: 10 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('schedule.closeLineMap')}
        onPress={onClose}
        className={round}
        style={{ backgroundColor: glassControl }}
      >
        <XIcon size={18} color={colors.text} />
      </Pressable>
      {detail && direction ? (
        <>
          <LineNumberBadge
            name={detail.line.name}
            color={detail.line.color}
            mode={detail.line.mode}
          />
          <View className="flex-1">
            <Text weight="extrabold" numberOfLines={1} className="text-[15px]">
              {t('schedule.toward', { place: direction.to })}
            </Text>
            <Text numberOfLines={1} className="text-[12px] text-text-muted">
              {t('schedule.stopCount', { count: direction.stops.length })}
              {running === undefined
                ? ''
                : ` · ${running === 0 ? t('schedule.noneRunning') : t('schedule.running', { count: running })}`}
            </Text>
          </View>
        </>
      ) : loading ? (
        <View
          className="h-10 flex-1 flex-row items-center"
          style={{ gap: 8 }}
          accessibilityLabel={t('schedule.loading')}
        >
          <ActivityIndicator color={colors.textMuted} />
          <Text className="text-[14px] text-text-muted">{t('schedule.loadingLine')}</Text>
        </View>
      ) : (
        <Pressable
          hitSlop={4}
          accessibilityRole="button"
          onPress={onRetry}
          className="h-10 flex-1 flex-row items-center"
          style={{ gap: 8 }}
        >
          <Text weight="bold" numberOfLines={1} className="shrink text-[14px]">
            {offline ? t('schedule.offlineTitle') : t('schedule.lineMapError')}
          </Text>
          <ArrowsClockwiseIcon size={16} color={colors.primaryText} />
          <Text weight="bold" className="text-[14px] text-primary-text">
            {t('common.retry')}
          </Text>
        </Pressable>
      )}
    </FrostedSurface>
  );
}
