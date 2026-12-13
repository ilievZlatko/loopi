import type { Icon } from 'phosphor-react-native';
import { Pressable } from 'react-native';

import { haptic } from '../haptics';
import { useTheme } from '../theme';
import { Text } from './Text';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** A Phosphor icon before the label: Fill when selected, Regular otherwise. */
  icon?: Icon;
  /** Tab for view switches, radio for one-of choices. */
  role?: 'tab' | 'radio';
  /** Small (36) in filter rows, medium (44) in forms. */
  size?: 'small' | 'medium';
  /** What an unselected chip sits on: nothing, a grey field or a white card. */
  tone?: 'plain' | 'field' | 'surface';
};

/**
 * A choice in a row of chips. Selected is a lavender fill with bolder ink
 * text and, with an icon, the Fill weight: never colour alone, and no ring
 * (design rules, "Readable without colour").
 */
export function Chip({
  label,
  selected,
  onPress,
  icon: ChipIcon,
  role = 'radio',
  size = 'small',
  tone = 'plain',
}: Props) {
  const { colors, shadow } = useTheme();
  // Minimum heights, so a chip grows with large text.
  const box = size === 'small' ? 'min-h-9 px-4 py-1.5' : 'min-h-11 px-4 py-2';
  const rest = { plain: '', field: 'bg-field', surface: 'bg-surface' }[tone];
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      // Small chips are 36 high: the extra reaches the 44-point target.
      hitSlop={size === 'small' ? { top: 4, bottom: 4 } : undefined}
      onPress={() => {
        if (!selected) haptic.selection();
        onPress();
      }}
      className={`${box} flex-row items-center justify-center rounded-full active:opacity-70 ${
        selected ? 'bg-primary' : rest
      }`}
      style={[!selected && tone === 'surface' ? shadow : null, { gap: 6 }]}
    >
      {ChipIcon ? (
        <ChipIcon
          size={size === 'small' ? 16 : 18}
          weight={selected ? 'fill' : 'regular'}
          color={selected ? colors.ink : colors.text}
        />
      ) : null}
      <Text
        weight={selected ? 'extrabold' : 'semibold'}
        className={`${size === 'small' ? 'text-[14px]' : 'text-[15px]'} ${
          selected ? 'text-ink' : tone === 'plain' ? 'text-text-muted' : ''
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
