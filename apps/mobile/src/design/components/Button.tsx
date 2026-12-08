import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  loading?: boolean;
  variant?: 'primary' | 'quiet';
};

/**
 * The main action (buy, pay, continue), 56 high and fully round: a black bar
 * (white in dark) with the label in the middle. Quiet is a grey bar.
 */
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
  const primary = variant === 'primary';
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
      className={`h-14 flex-row items-center justify-center rounded-full px-6 active:scale-[0.98] ${
        primary ? 'bg-cta' : 'bg-field'
      } ${disabled && !loading ? 'opacity-50' : ''}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={primary ? colors.onCta : colors.text} />
      ) : (
        <Text weight="semibold" className={`text-base ${primary ? 'text-on-cta' : ''}`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
