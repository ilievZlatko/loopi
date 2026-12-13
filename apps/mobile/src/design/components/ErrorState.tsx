import { WarningCircleIcon, WifiSlashIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ApiException } from '@/core/api/errors';

import { useTheme } from '../theme';
import { Button } from './Button';
import { Text } from './Text';

/**
 * A load that failed, in a card: offline (no connection) or an error on
 * our side, each with its own icon and words, and Try again.
 */
export function ErrorState({
  error,
  onRetry,
  title,
  body,
  offlineBody,
}: {
  error: unknown;
  onRetry: () => void;
  /** What failed, such as "Tickets didn't load". */
  title: string;
  body?: string;
  /** What needs a connection; "Check your connection and try again." by default. */
  offlineBody?: string;
}) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const offline = error instanceof ApiException && error.code === 'offline';
  const Glyph = offline ? WifiSlashIcon : WarningCircleIcon;
  const text = offline ? (offlineBody ?? t('common.offlineBody')) : body;
  return (
    <View className="items-center rounded-card bg-surface p-6" style={shadow}>
      <Glyph size={32} weight="duotone" color={colors.primaryText} />
      <Text weight="extrabold" accessibilityRole="header" className="mt-3 text-center text-base">
        {offline ? t('common.offlineTitle') : title}
      </Text>
      {text ? <Text className="mt-1 text-center text-[14px] text-text-muted">{text}</Text> : null}
      <Button
        label={t('common.retry')}
        variant="quiet"
        size="medium"
        className="mt-4"
        onPress={onRetry}
      />
    </View>
  );
}
