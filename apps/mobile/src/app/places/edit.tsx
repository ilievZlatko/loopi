import { router, useLocalSearchParams } from 'expo-router';
import { CaretRightIcon, MapPinIcon, TagIcon } from 'phosphor-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { TextField } from '@/design/components/TextField';
import { useTheme } from '@/design/theme';
import { usePlaceDraft } from '@/features/places/draft';
import { freeKinds } from '@/features/places/kinds';
import { PlaceIcon } from '@/features/places/PlaceIcon';
import { useDeletePlace, useSavedPlaces, useSavePlace } from '@/features/places/queries';
import { ScreenHeader } from '@/features/places/ScreenHeader';

/** Add or change a saved place: kind, name, where it is; or delete it. */
export default function EditPlaceScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const saved = useSavedPlaces().data ?? [];
  const existing = saved.find((p) => p.id === id);
  const draft = usePlaceDraft();
  const save = useSavePlace();
  const remove = useDeletePlace();
  const kinds = freeKinds(saved, id);

  // Start once per screen: from the saved place, or a new one of the first free kind.
  const start = draft.start;
  const firstFree = kinds[0];
  useEffect(() => {
    start(existing, existing ? undefined : firstFree);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const name = draft.kind === 'other' ? draft.name.trim() : t(`places.kinds.${draft.kind}`);
  const ready = !!draft.location && name.length > 0;
  const failure = save.error ?? remove.error;
  const error =
    failure instanceof ApiException
      ? failure.code === 'offline'
        ? t('places.offline')
        : failure.code === 'place_kind_taken'
          ? t('places.kindTaken')
          : failure.code === 'too_many_places'
            ? t('places.tooMany')
            : t('places.saveError')
      : failure
        ? t('places.saveError')
        : null;

  const onSave = () => {
    if (!draft.location) return;
    save.mutate(
      {
        id: existing?.id,
        place: {
          kind: draft.kind,
          name: name.slice(0, 60),
          // Keep the place's own name too: "Centre, Varna" alone says little.
          address: [draft.location.name, draft.location.address]
            .filter((part, i, all) => part && all.indexOf(part) === i)
            .join(', ')
            .slice(0, 200),
          lat: draft.location.lat,
          lon: draft.location.lon,
        },
      },
      { onSuccess: () => router.back() },
    );
  };

  const onDelete = () =>
    existing &&
    Alert.alert(t('places.deleteTitle'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('places.delete'),
        style: 'destructive',
        onPress: () => remove.mutate(existing.id, { onSuccess: () => router.back() }),
      },
    ]);

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <ScreenHeader title={existing ? t('places.editTitle') : t('places.newTitle')} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 pb-10 pt-2"
        contentContainerStyle={{ gap: 18 }}
      >
        <View style={{ gap: 8 }}>
          <Text weight="bold" className="ml-1 text-[13px] text-text-muted">
            {t('places.kind')}
          </Text>
          <View className="flex-row flex-wrap" style={{ gap: 8 }}>
            {kinds.map((kind) => {
              const selected = draft.kind === kind;
              return (
                <Pressable
                  key={kind}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => draft.set({ kind })}
                  className={`h-11 flex-row items-center rounded-full px-4 active:opacity-70 ${
                    selected ? 'bg-primary' : 'bg-surface'
                  }`}
                  style={[selected ? undefined : shadow, { gap: 8 }]}
                >
                  <PlaceIcon
                    kind={kind}
                    size={18}
                    weight={selected ? 'fill' : 'regular'}
                    color={selected ? colors.ink : colors.text}
                  />
                  <Text
                    weight={selected ? 'bold' : 'regular'}
                    className={`text-[15px] ${selected ? 'text-ink' : ''}`}
                  >
                    {t(`places.kinds.${kind}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {draft.kind === 'other' ? (
          <View style={{ gap: 8 }}>
            <Text weight="bold" className="ml-1 text-[13px] text-text-muted">
              {t('places.name')}
            </Text>
            <TextField
              icon={TagIcon}
              placeholder={t('places.namePlaceholder')}
              value={draft.name}
              onChangeText={(text) => draft.set({ name: text })}
              maxLength={60}
              autoCapitalize="sentences"
              returnKeyType="done"
            />
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <Text weight="bold" className="ml-1 text-[13px] text-text-muted">
            {t('places.location')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/places/search')}
            className="min-h-[56px] flex-row items-center rounded-card bg-surface px-4 py-3 active:opacity-70"
            style={[shadow, { gap: 12 }]}
          >
            <MapPinIcon size={20} color={colors.text} />
            <View className="flex-1">
              {draft.location ? (
                <>
                  <Text weight="bold" numberOfLines={1} className="text-[15px]">
                    {draft.location.name}
                  </Text>
                  {draft.location.address ? (
                    <Text numberOfLines={1} className="text-[13px] text-text-muted">
                      {draft.location.address}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text className="text-[15px] text-text-muted">{t('places.chooseLocation')}</Text>
              )}
            </View>
            <CaretRightIcon size={16} color={colors.textMuted} />
          </Pressable>
        </View>

        <ErrorText message={error} />
        <Button
          label={t('places.save')}
          disabled={!ready || remove.isPending}
          loading={save.isPending}
          onPress={onSave}
        />
        {existing ? (
          <Pressable
            accessibilityRole="button"
            disabled={remove.isPending || save.isPending}
            onPress={onDelete}
            className="min-h-[48px] items-center justify-center active:opacity-70"
          >
            <Text weight="semibold" className="text-[15px] text-text-muted">
              {t('places.delete')}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
