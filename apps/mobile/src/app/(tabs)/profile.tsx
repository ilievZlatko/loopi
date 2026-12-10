import { router } from 'expo-router';
import { PencilSimpleIcon, UserCircleIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useDeleteAccount } from '@/features/profile/account';
import { initials } from '@/features/shell/initials';
import { useTabBottomSpace } from '@/features/wallet/pill';

/**
 * Screen 25, Profile: the rider's account (initials, name, email, edit,
 * sign out, delete), or for a guest, why to sign in. Photo, ride stats,
 * saved places, payment methods and ticket history come with their features.
 */
export default function ProfileScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t } = useTranslation();
  const { status, user } = useSession();
  const { colors, shadow } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const remove = useDeleteAccount();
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
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/profile-edit')}
              className="h-10 flex-row items-center rounded-full bg-field px-4 active:opacity-70"
              style={{ gap: 6 }}
            >
              <PencilSimpleIcon size={16} color={colors.text} />
              <Text weight="bold" className="text-[15px]">
                {t('profile.edit')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {signedIn ? (
          <>
            <View className="items-center rounded-card bg-surface p-6" style={shadow}>
              <View className="h-24 w-24 items-center justify-center rounded-full bg-primary">
                <Text weight="black" className="text-[32px] text-ink">
                  {initials(user.display_name, user.email)}
                </Text>
              </View>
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
                <Text weight="semibold" className="text-[15px] text-text-muted">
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
