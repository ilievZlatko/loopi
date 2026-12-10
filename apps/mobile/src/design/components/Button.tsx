import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

type Props = Omit<PressableProps, 'children'> & {
  label: string;
  loading?: boolean;
  variant?: 'primary' | 'positive' | 'quiet';
};

/**
 * An action button, 56 high and fully round, the label in the middle.
 * Primary (continue, sign in, retry) is a black bar, white in dark. Positive
 * is the green accent, for actions that commit something good: buy, pay,
 * activate, start a trip. Quiet is a grey bar, for the secondary choice.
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
  const fill = { primary: 'bg-cta', positive: 'bg-accent', quiet: 'bg-field' }[variant];
  const ink = { primary: 'text-on-cta', positive: 'text-on-accent', quiet: '' }[variant];
  const spinner = { primary: colors.onCta, positive: colors.onAccent, quiet: colors.text }[variant];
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
        fill
      } ${disabled && !loading ? 'opacity-50' : ''}`}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={spinner} />
      ) : (
        <Text weight="semibold" className={`text-base ${ink}`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
