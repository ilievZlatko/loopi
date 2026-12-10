import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { usePlaceDraft } from '@/features/places/draft';
import { PlaceSearch } from '@/features/plan/PlaceSearch';

/** Where a saved place is: search for it, or choose it on the map. */
export default function SavedPlaceSearchScreen() {
  const { t } = useTranslation();
  const { sheet } = useTheme();
  const [text, setText] = useState('');
  const setDraft = usePlaceDraft((s) => s.set);

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: sheet.fill }}
    >
      <View className="flex-1 px-4 pt-3">
        <PlaceSearch
          title={t('places.location')}
          text={text}
          onText={setText}
          onClose={() => router.back()}
          savedPlaces={false}
          onChoose={(endpoint) => {
            if (endpoint.kind === 'place') {
              setDraft({ location: endpoint.place });
              router.back();
            } else {
              // Current location: confirm the spot on the map, which names it.
              router.replace({ pathname: '/places/map', params: { here: '1' } });
            }
          }}
          onChooseOnMap={() => router.replace('/places/map')}
        />
      </View>
    </SafeAreaView>
  );
}
