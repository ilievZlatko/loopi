import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { initialView } from '@/features/plan/map-view';
import { PickOnMap } from '@/features/plan/PickOnMap';
import { useRecentPlaces } from '@/features/plan/recent-places';
import { type Field, useRiderPosition, useTrip } from '@/features/plan/trip-store';

/** Screen 8, Pick on map: choose A or B by moving the map under a pin. */
export default function PickOnMapScreen() {
  const { field: param } = useLocalSearchParams<{ field?: string }>();
  const field: Field = param === 'from' ? 'from' : 'to';
  const { t } = useTranslation();
  const endpoint = useTrip((s) => s[field]);
  const setEndpoint = useTrip((s) => s.setEndpoint);
  const remember = useRecentPlaces((s) => s.remember);
  const position = useRiderPosition((s) => s.position);

  // Open on the place already in the field, else on the rider, else on Varna.
  const start =
    endpoint?.kind === 'place'
      ? ([endpoint.place.lon, endpoint.place.lat] as const)
      : initialView(position).center;

  return (
    <PickOnMap
      title={field === 'from' ? t('plan.pick.titleFrom') : t('plan.pick.titleTo')}
      start={[start[0], start[1]]}
      onBack={() => router.back()}
      onConfirm={(place) => {
        setEndpoint(field, { kind: 'place', place });
        if (!place.id.startsWith('pin:')) remember(place);
        router.back();
      }}
    />
  );
}
