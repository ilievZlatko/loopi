import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/design/theme';

/**
 * The frosted glass of the bars and cards that float over the map: the tab
 * bar, the ticket pill, the trip bar and the cards at the top. A blur tinted
 * with `tabBar.fill` and a thin rim, so they all look the same in light and
 * dark. Put it first inside a view that has the shape's radius.
 *
 * Android blurs only content wrapped in a `BlurTargetView`, which the map
 * (its own GL view) can't be. There the glass is solid instead, so
 * stop pins and list text don't show through the fields and the tab bar.
 */
export function FrostedBackdrop({ radius }: { radius: number }) {
  const { tabBar } = useTheme();
  if (Platform.OS === 'android') {
    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: radius,
            backgroundColor: tabBar.solidFill,
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: tabBar.line,
          },
        ]}
      />
    );
  }
  return (
    <BlurView
      intensity={40}
      tint={tabBar.blur}
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: radius,
          overflow: 'hidden',
          backgroundColor: tabBar.fill,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: tabBar.line,
        },
      ]}
    />
  );
}

/** A view on the frosted glass, with the floating shadow. */
export function FrostedSurface({
  radius,
  className,
  style,
  children,
}: {
  radius: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { shadow } = useTheme();
  return (
    <View className={className} style={[shadow, { borderRadius: radius }, style]}>
      <FrostedBackdrop radius={radius} />
      {children}
    </View>
  );
}
