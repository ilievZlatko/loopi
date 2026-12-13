import { Pressable, View } from 'react-native';

import { useTheme } from '../theme';
import { Text } from './Text';

type Option<T extends string> = { key: T; label: string };

/**
 * Two or three tabs in a pill: a white track (dark grey in dark) and the
 * selected tab black (white in dark), the others in muted text. On a white
 * card pass `onSurface` so the track is the field grey and still shows; on
 * the page it gets the compact paper shadow, so it stands out.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  onSurface = false,
  role = 'tab',
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  onSurface?: boolean;
  /** `radio` for a choice inside a form, `tab` for switching views. */
  role?: 'tab' | 'radio';
}) {
  const { paperShadow } = useTheme();
  return (
    <View
      accessibilityRole={role === 'tab' ? 'tablist' : 'radiogroup'}
      className={`flex-row rounded-full p-1 ${onSurface ? 'bg-field' : 'bg-surface'}`}
      style={onSurface ? undefined : paperShadow}
    >
      {options.map((o) => {
        const selected = value === o.key;
        return (
          <Pressable
            key={o.key}
            accessibilityRole={role}
            accessibilityState={role === 'tab' ? { selected } : { checked: selected }}
            onPress={() => onChange(o.key)}
            hitSlop={{ top: 4, bottom: 4 }}
            className={`min-h-10 py-1.5 flex-1 items-center justify-center rounded-full px-3 ${selected ? 'bg-cta' : ''}`}
          >
            <Text
              weight={selected ? 'extrabold' : 'bold'}
              numberOfLines={1}
              className={selected ? 'text-on-cta' : 'text-text-muted'}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
