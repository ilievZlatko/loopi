import Constants from 'expo-constants';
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

/** Screen 25, Settings: the account for now; preferences come with their features. */
export default function SettingsScreen() {
  const { t } = useTranslation();
  const { status, user } = useSession();
  const { colors, shadow } = useTheme();
  const [signingOut, setSigningOut] = useState(false);
  const signedIn = status === 'signedIn' && user;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView contentContainerClassName="px-4 pb-32 pt-4">
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.settings')}
        </Text>
        <Text weight="extrabold" className="mb-2 ml-1 text-[13px] uppercase text-text-muted">
          {t('settings.account')}
        </Text>
        <View className="rounded-card bg-surface p-5" style={shadow}>
          {signedIn ? (
            <View className="flex-row items-center">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                <Text weight="black" className="text-base text-ink">
                  {initials(user.display_name, user.email)}
                </Text>
              </View>
              <View className="ml-4 flex-1">
                {user.display_name ? (
                  <Text weight="extrabold" className="text-base">
                    {user.display_name}
                  </Text>
                ) : null}
                {user.email ? <Text className="text-sm text-text-muted">{user.email}</Text> : null}
              </View>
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
        <Text className="mt-6 text-center text-xs text-text-muted">
          {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
