import type { Icon } from 'phosphor-react-native';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme';

type Props = Omit<PressableProps, 'children' | 'style'> & {
  style?: StyleProp<ViewStyle>;
  icon: Icon;
  /** Read out as the button's name: there is no visible text. */
  label: string;
  /** Medium (44) for back buttons and headers, small (40) for closing a sheet or card. */
  size?: 'medium' | 'small';
  /** Field (grey) by default; surface (white) over a map or image; glass inside a frosted card. */
  tone?: 'field' | 'surface' | 'glass';
};

/** A round button with only an icon, such as Back or Close. */
export function IconButton({
  icon: Glyph,
  label,
  size = 'medium',
  tone = 'field',
  style,
  ...props
}: Props) {
  const { colors, glassControl } = useTheme();
  const box = size === 'medium' ? 'h-11 w-11' : 'h-10 w-10';
  const fill = { field: 'bg-field', surface: 'bg-surface', glass: '' }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      className={`${box} items-center justify-center rounded-full active:opacity-70 ${fill}`}
      style={[tone === 'glass' ? { backgroundColor: glassControl } : null, style]}
      {...props}
    >
      <Glyph size={size === 'medium' ? 20 : 18} color={colors.text} />
    </Pressable>
  );
}
