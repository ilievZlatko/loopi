import { StarIcon, TicketIcon, type Icon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { session } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import type { SignInReason } from './sign-in-prompt';

const ICONS: Record<SignInReason, Icon> = { buy: TicketIcon, favourite: StarIcon };

/**
 * The sheet a guest sees when they try something that needs an account:
 * why, Sign in (which also leads to Create account), and Not now.
 */
export function SignInPrompt({ reason, onClose }: { reason: SignInReason; onClose: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const Glyph = ICONS[reason];
  return (
    <View className="px-5 pb-4 pt-6" style={{ gap: 20 }}>
      <View className="items-center" style={{ gap: 12 }}>
        <View className="h-16 w-16 items-center justify-center rounded-[20px] bg-primary-soft">
          <Glyph size={34} weight="duotone" color={colors.primaryText} />
        </View>
        <Text weight="black" accessibilityRole="header" className="text-center text-2xl">
          {t(`signInPrompt.${reason}Title`)}
        </Text>
        <Text className="text-center text-[15px] text-text-muted">
          {t(`signInPrompt.${reason}Body`)}
        </Text>
      </View>
      <View style={{ gap: 8 }}>
        <Button
          label={t('claim.signIn')}
          onPress={() => {
            onClose();
            session.showSignIn();
          }}
        />
        <Button label={t('signInPrompt.notNow')} variant="quiet" onPress={onClose} />
      </View>
    </View>
  );
}
