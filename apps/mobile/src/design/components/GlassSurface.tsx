import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { cssInterop } from 'nativewind';
import type { ReactNode } from 'react';
import { type StyleProp, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/design/theme';

// Let NativeWind classes (radius, padding, layout) style the native glass view.
cssInterop(GlassView, { className: 'style' });

/**
 * A card or bar floating over the map: Apple's Liquid Glass on iOS 26,
 * frosted glass with a thin rim and a soft shadow elsewhere. Give it its
 * shape (radius, padding, layout) through `className` and `style`.
 */
export function GlassSurface({
  className,
  style,
  children,
}: {
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  const { glass, shadow } = useTheme();
  if (isLiquidGlassAvailable()) {
    return (
      <GlassView glassEffectStyle="regular" className={className} style={style}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      className={className}
      style={[
        { backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 },
        shadow,
        style,
      ]}
    >
      {children}
    </View>
  );
}
