import type { Place } from '@loopi/api-client';
import {
  ClockCounterClockwiseIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  MapTrifoldIcon,
  NavigationArrowIcon,
  WarningCircleIcon,
  WifiSlashIcon,
  XIcon,
} from 'phosphor-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, FlatList, Pressable, TextInput, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { fontFor, Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { asPlace, placeTitle } from '../places/kinds';
import { PlaceIcon } from '../places/PlaceIcon';
import { useSavedPlaces } from '../places/queries';
import { usePlaceSearch } from './queries';
import { useRecentPlaces } from './recent-places';
import { type Endpoint, useRiderPosition } from './trip-store';

const inputFont = fontFor('regular');

/**
 * Place search (screen 7): a search field, "Current location" when we know
 * it, "Choose on map", the rider's recent places, and suggestions as they
 * type, with loading, no results, error and offline states. Signed-in
 * riders also see their saved places.
 */
export function PlaceSearch({
  title,
  text,
  onText,
  onClose,
  onChoose,
  onChooseOnMap,
  savedPlaces: showSaved = true,
}: {
  title: string;
  text: string;
  onText: (text: string) => void;
  onClose: () => void;
  onChoose: (endpoint: Endpoint) => void;
  onChooseOnMap: () => void;
  /** List the rider's saved places; off when choosing where a saved place is. */
  savedPlaces?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const position = useRiderPosition((s) => s.position);
  const query = usePlaceSearch(text);
  const typed = text.trim().length >= 2;
  const recent = useRecentPlaces();
  const loadRecent = recent.load;
  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);
  const places = typed ? (query.data ?? []) : recent.places;
  const savedQuery = useSavedPlaces();
  const saved = showSaved && !typed ? (savedQuery.data ?? []) : [];

  let status: React.ReactElement | undefined;
  if (!typed) {
    status =
      recent.places.length === 0 && saved.length === 0 ? (
        <Hint text={t('plan.searchHint')} />
      ) : undefined;
  } else if (query.isError) {
    const offline = query.error instanceof ApiException && query.error.code === 'offline';
    status = (
      <Hint
        icon={offline ? WifiSlashIcon : WarningCircleIcon}
        text={t(offline ? 'plan.searchOffline' : 'plan.searchError')}
      />
    );
  } else if (query.isPending || (query.isFetching && places.length === 0)) {
    status = <ActivityIndicator className="mt-6" color={colors.textMuted} />;
  } else if (places.length === 0) {
    status = <Hint text={t('plan.noPlaces', { text: text.trim() })} />;
  }

  return (
    <View className="flex-1">
      <View className="flex-row items-center" style={{ gap: 10 }}>
        <View
          className="h-14 flex-1 flex-row items-center rounded-field bg-field px-4"
          style={{ gap: 10 }}
        >
          <MagnifyingGlassIcon size={20} color={colors.textMuted} />
          <TextInput
            autoFocus
            value={text}
            onChangeText={onText}
            accessibilityLabel={title}
            placeholder={title}
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            returnKeyType="search"
            className={`h-full flex-1 ${inputFont.className} text-[16px] text-text`}
          />
          {text ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('plan.clearSearch')}
              onPress={() => onText('')}
              hitSlop={10}
            >
              <XIcon size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          hitSlop={8}
          className="h-11 justify-center"
        >
          <Text weight="bold" className="text-[15px] text-primary-text">
            {t('common.cancel')}
          </Text>
        </Pressable>
      </View>

      <FlatList
        className="mt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={places}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={
          <>
            {position ? (
              <Row
                icon={<NavigationArrowIcon size={20} weight="fill" color={colors.primaryText} />}
                title={t('plan.currentLocation')}
                onPress={() => onChoose({ kind: 'current' })}
              />
            ) : null}
            <Row
              icon={<MapTrifoldIcon size={20} color={colors.text} />}
              title={t('plan.chooseOnMap')}
              onPress={onChooseOnMap}
            />
            {saved.length > 0 ? (
              <>
                <Text weight="black" accessibilityRole="header" className="mt-5 text-[15px]">
                  {t('places.title')}
                </Text>
                {saved.map((place) => (
                  <Row
                    key={place.id}
                    icon={<PlaceIcon kind={place.kind} color={colors.text} />}
                    title={placeTitle(place, t)}
                    subtitle={place.address}
                    onPress={() => onChoose({ kind: 'place', place: asPlace(place, t) })}
                  />
                ))}
              </>
            ) : null}
            {!typed && recent.places.length > 0 ? (
              <View className="mt-5 flex-row items-center justify-between">
                <Text weight="black" accessibilityRole="header" className="text-[15px]">
                  {t('plan.recent')}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('plan.clearRecentLabel')}
                  onPress={recent.clear}
                  hitSlop={10}
                >
                  <Text weight="bold" className="text-[14px] text-primary-text">
                    {t('plan.clearRecent')}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        }
        ListFooterComponent={status}
        renderItem={({ item }: { item: Place }) => (
          <Row
            icon={
              typed ? (
                <MapPinIcon size={20} color={colors.text} />
              ) : (
                <ClockCounterClockwiseIcon size={20} color={colors.text} />
              )
            }
            title={item.name}
            subtitle={item.address}
            onPress={() => onChoose({ kind: 'place', place: item })}
          />
        )}
      />
    </View>
  );
}

function Row({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      onPress={onPress}
      className="min-h-[60px] flex-row items-center border-b border-line py-2.5 active:opacity-70"
      style={{ gap: 14 }}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-field">{icon}</View>
      <View className="flex-1">
        <Text weight="extrabold" numberOfLines={1} className="text-[16px]">
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} className="text-[14px] text-text-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

function Hint({ text, icon: HintIcon }: { text: string; icon?: typeof MapPinIcon }) {
  const { colors } = useTheme();
  return (
    <View className="mt-6 flex-row items-center justify-center px-6" style={{ gap: 8 }}>
      {HintIcon ? <HintIcon size={18} color={colors.textMuted} /> : null}
      <Text className="text-center text-[15px] text-text-muted">{text}</Text>
    </View>
  );
}
