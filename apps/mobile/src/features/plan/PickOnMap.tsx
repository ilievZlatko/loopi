import type { Place } from '@loopi/api-client';
import { useReduceMotion } from '@/core/preferences';
import { Camera, Map } from '@maplibre/maplibre-react-native';
import { ArrowLeftIcon, MapPinIcon, WarningCircleIcon, WifiSlashIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { palettes } from '@/design/tokens';

import { minimalMapStyle } from './map-style';
import { type LngLat, STREET_ZOOM } from './map-view';
import { pinState } from './pin-state';
import { useReversePlace } from './queries';

/**
 * Pick on map (screen 8): the map moves under a fixed pin, the card names
 * the place under it, and Confirm uses it as A or B.
 */
export function PickOnMap({
  title,
  start,
  onBack,
  onConfirm,
}: {
  title: string;
  /** Where the map opens. */
  start: LngLat;
  onBack: () => void;
  onConfirm: (place: Place) => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, glass, shadow, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [point, setPoint] = useState<{ lat: number; lon: number } | undefined>({
    lat: start[1],
    lon: start[0],
  });
  const lookup = useReversePlace(point);
  const state = pinState(point, lookup, t('plan.pick.unnamed'));

  // The pin lifts while the map moves and drops when it stops.
  const pinStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: withTiming(state.kind === 'moving' ? -10 : 0, {
          duration: reduceMotion ? 0 : 150,
        }),
      },
    ],
  }));

  const chosen = state.kind === 'place' || state.kind === 'unnamed' ? state.place : undefined;
  const cardGlass = { backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 };

  return (
    <View className="flex-1 bg-bg">
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={minimalMapStyle(i18n.language, scheme)}
        accessibilityLabel={t('plan.map')}
        attribution
        tintColor={colors.primaryText}
        attributionPosition={{ top: insets.top + 72, right: 12 }}
        logo={false}
        compass={false}
        touchPitch={false}
        touchRotate={false}
        onRegionWillChange={() => setPoint(undefined)}
        onRegionDidChange={(e) => {
          const [lon, lat] = e.nativeEvent.center;
          setPoint({ lat, lon });
        }}
      >
        <Camera initialViewState={{ center: start, zoom: STREET_ZOOM + 1 }} />
      </Map>

      {/* The pin's tip marks the map's centre. */}
      <View
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        className="items-center justify-center"
      >
        <Animated.View style={[{ marginBottom: 44 }, pinStyle]}>
          <MapPinIcon size={48} weight="fill" color={colors.primary} />
        </Animated.View>
        <View
          className="absolute h-2 w-2 rounded-full"
          style={{ backgroundColor: palettes.light.ink, opacity: 0.35 }}
        />
      </View>

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 flex-row items-center px-4"
        style={{ paddingTop: insets.top + 8, gap: 12 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={onBack}
          className="h-12 w-12 items-center justify-center rounded-full active:scale-95"
          style={[cardGlass, shadow]}
        >
          <ArrowLeftIcon size={22} color={colors.text} />
        </Pressable>
        <View className="h-12 flex-1 justify-center rounded-full px-5" style={[cardGlass, shadow]}>
          <Text
            weight="extrabold"
            numberOfLines={1}
            accessibilityRole="header"
            className="text-[16px]"
          >
            {title}
          </Text>
        </View>
      </View>

      <View
        className="absolute inset-x-4 rounded-card p-4"
        style={[cardGlass, shadow, { bottom: Math.max(insets.bottom, 16), gap: 14 }]}
      >
        <View
          accessibilityLiveRegion="polite"
          className="min-h-[52px] flex-row items-center"
          style={{ gap: 12 }}
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-soft">
            {state.kind === 'outside' || state.kind === 'error' ? (
              <WarningCircleIcon size={22} weight="duotone" color={colors.primaryText} />
            ) : state.kind === 'offline' ? (
              <WifiSlashIcon size={22} weight="duotone" color={colors.primaryText} />
            ) : (
              <MapPinIcon size={22} weight="duotone" color={colors.primaryText} />
            )}
          </View>
          <View className="flex-1">
            {state.kind === 'moving' || state.kind === 'loading' ? (
              <View className="flex-row items-center" style={{ gap: 8 }}>
                <ActivityIndicator color={colors.textMuted} />
                <Text className="text-[15px] text-text-muted">{t('plan.pick.finding')}</Text>
              </View>
            ) : chosen ? (
              <>
                <Text weight="extrabold" numberOfLines={1} className="text-[16px]">
                  {chosen.name}
                </Text>
                <Text numberOfLines={1} className="text-[14px] text-text-muted">
                  {chosen.address || t('plan.pick.unnamedHint')}
                </Text>
              </>
            ) : (
              <>
                <Text weight="extrabold" className="text-[16px]">
                  {t(`plan.pick.${state.kind}Title`)}
                </Text>
                <Text className="text-[14px] text-text-muted">
                  {t(`plan.pick.${state.kind}Body`)}
                </Text>
              </>
            )}
          </View>
        </View>
        <Button
          label={t('plan.pick.confirm')}
          disabled={!chosen}
          onPress={() => chosen && onConfirm(chosen)}
        />
      </View>
    </View>
  );
}
