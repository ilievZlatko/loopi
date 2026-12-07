import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { session, useSession } from '@/core/api/api';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { initials } from './initials';

/** The avatar in the top right corner, or "Sign in" for guests. */
export function AccountButton() {
  const { t } = useTranslation();
  const { status, user } = useSession();
  const { glass, shadow } = useTheme();
  if (status !== 'signedIn' || !user) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => session.showSignIn()}
        className="h-11 justify-center rounded-full px-4"
        style={[{ backgroundColor: glass.fill }, shadow]}
      >
        <Text weight="extrabold" className="text-sm">
          {t('auth.signIn')}
        </Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('settings.signedInAs', { name: user.display_name || user.email || '' })}
      onPress={() => router.navigate('/settings')}
      className="h-11 w-11 items-center justify-center rounded-full bg-primary"
      style={shadow}
    >
      <Text weight="black" className="text-[15px] text-ink">
        {initials(user.display_name, user.email)}
      </Text>
    </Pressable>
  );
}
