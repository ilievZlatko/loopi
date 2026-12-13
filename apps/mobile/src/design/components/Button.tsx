import type { Icon } from 'phosphor-react-native';
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { haptic } from '../haptics';
import { useTheme } from '../theme';
import { Text } from './Text';

type Variant = 'primary' | 'positive' | 'quiet';
type Size = 'large' | 'medium' | 'small';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  style?: StyleProp<ViewStyle>;
  label: string;
  loading?: boolean;
  variant?: Variant;
  /** Large (56) for a screen's main action, medium (48) in sheets and cards, small (40) in headers. */
  size?: Size;
  /** A Phosphor icon before the label. */
  icon?: Icon;
  /** Extra classes for placement, such as `flex-1`. */
  className?: string;
};

const sizes: Record<Size, { box: string; text: string; icon: number }> = {
  // Minimum heights, so the button grows with large text instead of clipping it.
  large: { box: 'min-h-14 px-6 py-2', text: 'text-base', icon: 20 },
  medium: { box: 'min-h-12 px-5 py-2', text: 'text-[15px]', icon: 18 },
  small: { box: 'min-h-10 px-4 py-1.5', text: 'text-[15px]', icon: 16 },
};

/**
 * An action button, fully round, the label (and an optional icon) in the
 * middle. Primary (continue, sign in, retry) is a black bar, white in dark.
 * Positive is the chartreuse accent, for actions that commit something good:
 * buy, pay, activate, start a trip. Quiet is a grey bar, for the secondary
 * choice. Lavender is for selections, never a button.
 */
export function Button({
  label,
  loading = false,
  variant = 'primary',
  size = 'large',
  icon: ButtonIcon,
  className = '',
  style,
  disabled,
  onPress,
  ...props
}: Props) {
  const { colors } = useTheme();
  const inactive = disabled || loading;
  const fill = { primary: 'bg-cta', positive: 'bg-accent', quiet: 'bg-field' }[variant];
  const ink = { primary: 'text-on-cta', positive: 'text-on-accent', quiet: '' }[variant];
  const tint = { primary: colors.onCta, positive: colors.onAccent, quiet: colors.text }[variant];
  const { box, text, icon } = sizes[size];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      // Small buttons are 40 high: a little extra reaches the 44-point target.
      hitSlop={size === 'small' ? 4 : undefined}
      onPress={(event) => {
        haptic.light();
        onPress?.(event);
      }}
      className={`${box} flex-row items-center justify-center rounded-full active:scale-[0.98] ${fill} ${
        disabled && !loading ? 'opacity-50' : ''
      } ${className}`}
      style={[{ gap: 6 }, style]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={tint} />
      ) : (
        <>
          {ButtonIcon ? <ButtonIcon size={icon} color={tint} /> : null}
          <Text weight="semibold" className={`${text} ${ink}`}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
