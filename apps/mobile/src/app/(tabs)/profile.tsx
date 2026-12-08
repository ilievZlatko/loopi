import { UserCircle } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { initials } from '@/features/shell/initials';
import { useTabBottomSpace } from '@/features/wallet/pill';

/**
 * Screen 25, Profile: the rider's account (initials, name, email, sign
 * out), or for a guest, why to sign in. Ride stats, saved places, payment
 * methods and ticket history come with their features.
 */
export default function ProfileScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t } = useTranslation();
  const { status, user } = useSession();
  const { colors, shadow } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const signedIn = status === 'signedIn' && user;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.profile')}
        </Text>
        <View className="rounded-card bg-surface p-5" style={shadow}>
          {signedIn ? (
            <View className="items-center">
              <View className="h-20 w-20 items-center justify-center rounded-full bg-primary">
                <Text weight="black" className="text-2xl text-ink">
                  {initials(user.display_name, user.email)}
                </Text>
              </View>
              {user.display_name ? (
                <Text weight="extrabold" className="mt-3 text-lg">
                  {user.display_name}
                </Text>
              ) : null}
              {user.email ? <Text className="text-sm text-text-muted">{user.email}</Text> : null}
            </View>
          ) : (
            <View className="flex-row items-start">
              <UserCircle size={40} weight="duotone" color={colors.primaryText} />
              <View className="ml-4 flex-1">
                <Text weight="extrabold" className="text-base">
                  {t('settings.guestTitle')}
                </Text>
                <Text className="mt-1 text-sm text-text-muted">{t('settings.guestBody')}</Text>
              </View>
            </View>
          )}
          <View className="mt-5">
            {signedIn ? (
              <Button
                variant="quiet"
                label={t('auth.signOut')}
                loading={signingOut}
                onPress={async () => {
                  setSigningOut(true);
                  await session.signOut();
                }}
              />
            ) : (
              <Button label={t('auth.signIn')} onPress={() => session.showSignIn()} />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
