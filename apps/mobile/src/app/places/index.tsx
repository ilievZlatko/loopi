import { router } from 'expo-router';
import { CaretRightIcon, PlusIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { placeTitle } from '@/features/places/kinds';
import { PlaceIcon } from '@/features/places/PlaceIcon';
import { useSavedPlaces } from '@/features/places/queries';
import { ScreenHeader } from '@/features/places/ScreenHeader';

/** Screen 26, Saved places: the rider's shortcuts on Plan. */
export default function SavedPlacesScreen() {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const places = useSavedPlaces();
  const list = places.data ?? [];
  const offline = places.error instanceof ApiException && places.error.code === 'offline';

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <ScreenHeader title={t('places.title')} />
      <ScrollView contentContainerClassName="px-4 pb-10 pt-2" contentContainerStyle={{ gap: 16 }}>
        {places.isPending ? (
          <ActivityIndicator className="mt-6" color={colors.textMuted} />
        ) : places.isError ? (
          <View className="items-center rounded-card bg-surface p-5" style={[shadow, { gap: 12 }]}>
            <Text className="text-center text-[15px] text-text-muted">
              {t(offline ? 'places.offline' : 'places.error')}
            </Text>
            <Button variant="quiet" label={t('common.retry')} onPress={() => places.refetch()} />
          </View>
        ) : list.length > 0 ? (
          <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
            {list.map((place, i) => (
              <Pressable
                key={place.id}
                accessibilityRole="button"
                accessibilityLabel={`${placeTitle(place, t)}, ${place.address}`}
                onPress={() => router.push({ pathname: '/places/edit', params: { id: place.id } })}
                className={`min-h-[64px] flex-row items-center px-4 py-3 active:opacity-70 ${
                  i === 0 ? '' : 'border-t border-line'
                }`}
                style={{ gap: 12 }}
              >
                <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-field">
                  <PlaceIcon kind={place.kind} color={colors.text} />
                </View>
                <View className="flex-1">
                  <Text weight="bold" className="text-[15px]">
                    {placeTitle(place, t)}
                  </Text>
                  {place.address ? (
                    <Text numberOfLines={1} className="text-[13px] text-text-muted">
                      {place.address}
                    </Text>
                  ) : null}
                </View>
                <CaretRightIcon size={16} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {!places.isPending && !places.isError ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/places/edit')}
            className="min-h-[56px] flex-row items-center justify-center rounded-card border-2 border-dashed border-line active:opacity-70"
            style={{ gap: 8 }}
          >
            <PlusIcon size={18} weight="bold" color={colors.text} />
            <Text weight="bold" className="text-[15px]">
              {t('places.add')}
            </Text>
          </Pressable>
        ) : null}

        <Text className="px-1 text-[13px] text-text-muted">{t('places.hint')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
