import { router } from 'expo-router';
import {
  CameraIcon,
  CaretRightIcon,
  CreditCardIcon,
  MapPinIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  UserCircleIcon,
} from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useSavedPlaces } from '@/features/places/queries';
import { useDeleteAccount } from '@/features/profile/account';
import { Avatar } from '@/features/profile/Avatar';
import {
  choosePhoto,
  type PhotoSource,
  useRemovePhoto,
  useSetPhoto,
} from '@/features/profile/photo';
import { useTabBottomSpace } from '@/features/wallet/pill';

/**
 * Screen 25, Profile: the rider's account (initials, name, email, edit,
 * sign out, delete), or for a guest, why to sign in. Photo, ride stats,
 * and links to saved places, payment methods and ticket history.
 */
export default function ProfileScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t } = useTranslation();
  const { status, user } = useSession();
  const { colors, shadow } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const remove = useDeleteAccount();
  const setPhoto = useSetPhoto();
  const removePhoto = useRemovePhoto();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const places = useSavedPlaces();
  const signedIn = status === 'signedIn' && user;
  const deleteError =
    remove.error instanceof ApiException && remove.error.code === 'offline'
      ? t('errors.offline')
      : remove.error
        ? t('profile.deleteError')
        : null;

  const confirmDelete = () =>
    Alert.alert(t('profile.deleteTitle'), t('profile.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('profile.deleteConfirm'),
        style: 'destructive',
        onPress: () => remove.mutate(),
      },
    ]);

  const pick = async (source: PhotoSource) => {
    setPhotoError(null);
    try {
      const base64 = await choosePhoto(source);
      if (base64) await setPhoto.mutateAsync(base64);
    } catch (error) {
      const code = error instanceof ApiException ? error.code : 'unknown';
      setPhotoError(
        code === 'permission'
          ? t('profile.photoPermission')
          : code === 'offline'
            ? t('errors.offline')
            : t('profile.photoError'),
      );
    }
  };

  const photoOptions = () =>
    Alert.alert(t('profile.photo'), undefined, [
      { text: t('profile.photoCamera'), onPress: () => void pick('camera') },
      { text: t('profile.photoLibrary'), onPress: () => void pick('library') },
      ...(user?.photo_updated_at
        ? [
            {
              text: t('profile.photoRemove'),
              style: 'destructive' as const,
              onPress: () => {
                setPhotoError(null);
                removePhoto.mutate(undefined, {
                  onError: () => setPhotoError(t('profile.photoError')),
                });
              },
            },
          ]
        : []),
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  const photoBusy = setPhoto.isPending || removePhoto.isPending;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <View className="mb-4 flex-row items-center">
          <Text weight="black" accessibilityRole="header" className="flex-1 text-[28px]">
            {t('tabs.profile')}
          </Text>
          {signedIn ? (
            <Button
              label={t('profile.edit')}
              icon={PencilSimpleIcon}
              variant="quiet"
              size="small"
              onPress={() => router.push('/profile-edit')}
            />
          ) : null}
        </View>

        {signedIn ? (
          <>
            <View className="items-center rounded-card bg-surface p-6" style={shadow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('profile.photo')}
                disabled={photoBusy}
                onPress={photoOptions}
                className="active:opacity-80"
              >
                <Avatar user={user} size={96} />
                {photoBusy ? (
                  <View className="absolute inset-0 items-center justify-center rounded-full bg-black/40">
                    <ActivityIndicator color="#FFFFFF" />
                  </View>
                ) : null}
                <View
                  className="absolute bottom-0 right-0 h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-cta"
                  style={{ opacity: photoBusy ? 0.5 : 1 }}
                >
                  <CameraIcon size={16} weight="bold" color={colors.onCta} />
                </View>
              </Pressable>
              <ErrorText message={photoError} />
              {user.display_name ? (
                <Text weight="extrabold" className="mt-4 text-xl">
                  {user.display_name}
                </Text>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/profile-edit')}
                  className="mt-4 active:opacity-70"
                >
                  <Text weight="bold" className="text-[17px] text-primary-text underline">
                    {t('profile.noName')}
                  </Text>
                </Pressable>
              )}
              {user.email ? (
                <Text className="mt-1 text-sm text-text-muted">{user.email}</Text>
              ) : null}
            </View>

            <View className="mt-4 overflow-hidden rounded-card bg-surface" style={shadow}>
              {[
                {
                  icon: MapPinIcon,
                  label: t('places.title'),
                  count: places.data?.length,
                  href: '/places' as const,
                },
                {
                  icon: CreditCardIcon,
                  label: t('payments.title'),
                  href: '/payment-methods' as const,
                },
                { icon: ReceiptIcon, label: t('history.profileLink'), href: '/history' as const },
              ].map((link, i) => (
                <Pressable
                  key={link.href}
                  accessibilityRole="button"
                  accessibilityLabel={
                    link.count === undefined ? link.label : `${link.label}, ${link.count}`
                  }
                  onPress={() => router.push(link.href)}
                  className={`min-h-[56px] flex-row items-center px-4 py-3 active:opacity-70 ${
                    i === 0 ? '' : 'border-t border-line'
                  }`}
                  style={{ gap: 12 }}
                >
                  <link.icon size={22} color={colors.text} />
                  <Text weight="bold" className="flex-1 text-[15px]">
                    {link.label}
                  </Text>
                  {link.count !== undefined ? (
                    <Text className="text-[15px] text-text-muted">{link.count}</Text>
                  ) : null}
                  <CaretRightIcon size={16} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>

            <View className="mt-6" style={{ gap: 12 }}>
              <Button
                variant="quiet"
                label={t('auth.signOut')}
                loading={signingOut}
                disabled={remove.isPending}
                onPress={async () => {
                  setSigningOut(true);
                  await session.signOut();
                }}
              />
              <Pressable
                accessibilityRole="button"
                disabled={remove.isPending}
                onPress={confirmDelete}
                className="min-h-[48px] items-center justify-center active:opacity-70"
              >
                <Text weight="semibold" className="text-[15px] text-danger">
                  {remove.isPending ? '…' : t('profile.deleteAccount')}
                </Text>
              </Pressable>
              <ErrorText message={deleteError} />
            </View>
          </>
        ) : (
          <View className="rounded-card bg-surface p-5" style={shadow}>
            <View className="flex-row items-start">
              <UserCircleIcon size={40} weight="duotone" color={colors.primaryText} />
              <View className="ml-4 flex-1">
                <Text weight="extrabold" className="text-base">
                  {t('settings.guestTitle')}
                </Text>
                <Text className="mt-1 text-sm text-text-muted">{t('profile.guestPerks')}</Text>
              </View>
            </View>
            <View className="mt-5">
              <Button label={t('auth.signIn')} onPress={() => session.showSignIn()} />
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
