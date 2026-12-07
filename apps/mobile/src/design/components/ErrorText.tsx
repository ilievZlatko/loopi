import { WarningCircle } from 'phosphor-react-native';
import { View } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

/** A failed step's message, read out when it appears. */
export function ErrorText({ message }: { message?: string | null }) {
  const { colors } = useTheme();
  if (!message) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      className="mt-4 flex-row items-start"
    >
      <WarningCircle size={20} color={colors.danger} />
      <Text weight="semibold" className="ml-2 flex-1 text-danger">
        {message}
      </Text>
    </View>
  );
}
