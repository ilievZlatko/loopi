import { Camera, type CameraRef, Map, Marker } from '@maplibre/maplibre-react-native';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { AccountButton } from '@/features/shell/AccountButton';
import { TAB_BAR_HEIGHT } from '@/features/shell/TabBar';
import { LocateButton, RiderDot } from '@/features/plan/MapButtons';
import { initialView, mapStyleUrl, STREET_ZOOM } from '@/features/plan/map-view';
import { PlaceCard } from '@/features/plan/PlaceCard';
import { useRiderLocation } from '@/features/plan/useRiderLocation';

/** Screen 6, the Plan home: the map with the A and B fields over it. */
export default function PlanScreen() {
  const { t } = useTranslation();
  const { scheme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const { status, position, askAgain } = useRiderLocation();

  // Move to the rider once, when their location first comes in.
  const centred = useRef(false);
  useEffect(() => {
    if (!position || centred.current) return;
    centred.current = true;
    camera.current?.easeTo({ center: position, zoom: STREET_ZOOM, duration: 600 });
  }, [position]);

  const aboveTabBar = Math.max(insets.bottom, 12) + TAB_BAR_HEIGHT + 16;

  function locate() {
    if (position) camera.current?.easeTo({ center: position, zoom: STREET_ZOOM, duration: 400 });
    else void askAgain();
  }

  return (
    <View className="flex-1 bg-bg">
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={mapStyleUrl(scheme)}
        accessibilityLabel={t('plan.map')}
        attribution
        tintColor={colors.primaryText}
        attributionPosition={{ bottom: aboveTabBar - 8, left: 12 }}
        logo={false}
        compass={false}
        touchPitch={false}
      >
        <Camera ref={camera} initialViewState={initialView(position)} />
        {position ? (
          <Marker id="rider" lngLat={position} anchor="center">
            <RiderDot />
          </Marker>
        ) : null}
      </Map>

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 top-0 flex-row items-start px-4"
        style={{ paddingTop: insets.top + 8, gap: 12 }}
      >
        <PlaceCard hasLocation={status === 'granted' && position !== undefined} />
        <AccountButton />
      </View>

      <View pointerEvents="box-none" className="absolute right-4" style={{ bottom: aboveTabBar }}>
        <LocateButton onPress={locate} active={position !== undefined} />
      </View>
    </View>
  );
}
