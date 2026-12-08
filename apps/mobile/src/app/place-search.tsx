import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';

import { PlaceSearch } from '@/features/plan/PlaceSearch';
import { useRecentPlaces } from '@/features/plan/recent-places';
import { type Field, useTrip } from '@/features/plan/trip-store';

/** Screen 7, Place search: choose A or B. */
export default function PlaceSearchScreen() {
  const { field: param } = useLocalSearchParams<{ field?: string }>();
  const field: Field = param === 'from' ? 'from' : 'to';
  const { t } = useTranslation();
  const setEndpoint = useTrip((s) => s.setEndpoint);
  const remember = useRecentPlaces((s) => s.remember);
  const [text, setText] = useState('');
  const { sheet } = useTheme();

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: sheet.fill }}
    >
      <View className="flex-1 px-4 pt-3">
        <PlaceSearch
          title={field === 'from' ? t('plan.searchFrom') : t('plan.searchTo')}
          text={text}
          onText={setText}
          onClose={() => router.back()}
          onChoose={(endpoint) => {
            setEndpoint(field, endpoint);
            if (endpoint.kind === 'place') remember(endpoint.place);
            router.back();
          }}
          // The map replaces search, so Confirm lands back on the plan.
          onChooseOnMap={() => router.replace({ pathname: '/pick-on-map', params: { field } })}
        />
      </View>
    </SafeAreaView>
  );
}
