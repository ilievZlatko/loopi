import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, type PressableProps, View } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  loading?: boolean;
  variant?: 'primary' | 'quiet';
};

/** The main action (buy, pay, continue): brand blue with white text, 56 high. */
export function Button({
  label,
  loading = false,
  variant = 'primary',
  disabled,
  onPress,
  ...props
}: Props) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={(event) => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(event);
      }}
      className={`h-14 items-center justify-center rounded-control px-6 active:scale-[0.98] ${
        variant === 'primary' ? 'bg-primary' : 'bg-field'
      } ${disabled && !loading ? 'opacity-50' : ''}`}
      {...props}
    >
      <View className="flex-row items-center">
        {loading ? (
          <ActivityIndicator color={colors.ink} />
        ) : (
          <Text
            weight="extrabold"
            className={`text-base ${variant === 'primary' ? 'text-ink' : ''}`}
          >
            {label}
          </Text>
        )}
      </View>
    </Pressable>
  );
}
