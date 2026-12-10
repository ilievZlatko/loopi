import type { SavedPlace } from '@loopi/api-client';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { placeTitle } from './kinds';
import { PlaceIcon } from './PlaceIcon';
import { useSavedPlaces } from './queries';

/** Saved places as shortcuts under the A and B fields on Plan; nothing without any. */
export function SavedPlaceChips({ onChoose }: { onChoose: (place: SavedPlace) => void }) {
  const { t } = useTranslation();
  const { colors, paperShadow } = useTheme();
  const places = useSavedPlaces().data ?? [];
  if (places.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="-mx-4 mt-2"
      contentContainerClassName="px-4 pb-3"
      contentContainerStyle={{ gap: 8 }}
    >
      {places.map((place) => (
        <Pressable
          key={place.id}
          accessibilityRole="button"
          accessibilityLabel={t('places.goTo', { name: placeTitle(place, t) })}
          onPress={() => onChoose(place)}
          className="h-10 flex-row items-center rounded-full bg-surface px-4 active:opacity-70"
          style={[paperShadow, { gap: 6 }]}
        >
          <PlaceIcon kind={place.kind} size={16} color={colors.text} />
          <Text weight="bold" numberOfLines={1} className="max-w-[160px] text-[14px]">
            {placeTitle(place, t)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
