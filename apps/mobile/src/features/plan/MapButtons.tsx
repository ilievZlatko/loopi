import { NavigationArrow } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/design/theme';
import { palettes } from '@/design/tokens';

/** The round frosted Locate-me button on the map. */
export function LocateButton({ onPress, active }: { onPress: () => void; active: boolean }) {
  const { t } = useTranslation();
  const { colors, glass, shadow } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('plan.locateMe')}
      onPress={onPress}
      hitSlop={6}
      className="h-14 w-14 items-center justify-center rounded-full active:scale-95"
      style={[{ backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 }, shadow]}
    >
      <NavigationArrow
        size={22}
        weight={active ? 'fill' : 'regular'}
        color={active ? colors.primaryText : colors.text}
      />
    </Pressable>
  );
}

/** The rider on the map: a soft lavender halo around a white-ringed dot, in both themes. */
export function RiderDot() {
  const { colors } = useTheme();
  return (
    <View className="h-16 w-16 items-center justify-center rounded-full bg-primary/40">
      <View
        className="h-6 w-6 rounded-full"
        style={{
          backgroundColor: colors.primary,
          borderColor: palettes.light.surface,
          borderWidth: 4,
        }}
      />
    </View>
  );
}
