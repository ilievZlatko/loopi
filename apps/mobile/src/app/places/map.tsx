import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { usePlaceDraft } from '@/features/places/draft';
import { initialView } from '@/features/plan/map-view';
import { PickOnMap } from '@/features/plan/PickOnMap';
import { useRiderPosition } from '@/features/plan/trip-store';

/** Choose a saved place by moving the map under a pin. */
export default function SavedPlaceMapScreen() {
  const { here } = useLocalSearchParams<{ here?: string }>();
  const { t } = useTranslation();
  const location = usePlaceDraft((s) => s.location);
  const setDraft = usePlaceDraft((s) => s.set);
  const position = useRiderPosition((s) => s.position);

  const start =
    location && !here ? ([location.lon, location.lat] as const) : initialView(position).center;

  return (
    <PickOnMap
      title={t('places.pickTitle')}
      start={[start[0], start[1]]}
      onBack={() => router.back()}
      onConfirm={(place) => {
        setDraft({ location: place });
        router.back();
      }}
    />
  );
}
