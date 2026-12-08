import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { useTheme } from '../theme';

// The street pattern from the Figma component "Background/Map pattern", on a
// 402 × 874 grid, scaled to cover the screen.
const blocks: [string, number][] = [
  ['M290 874C300 800 360 760 402 740V874H290Z', 0.5],
  [
    'M92 300H52C36.536 300 24 312.536 24 328V342C24 357.464 36.536 370 52 370H92C107.464 370 120 357.464 120 342V328C120 312.536 107.464 300 92 300Z',
    0.45,
  ],
  [
    'M288 560H256C242.745 560 232 570.745 232 584V596C232 609.255 242.745 620 256 620H288C301.255 620 312 609.255 312 596V584C312 570.745 301.255 560 288 560Z',
    0.45,
  ],
];
const streets: [string, number][] = [
  ['M0 118L402 58', 4],
  ['M0 430L402 486', 4],
  ['M0 772L330 712', 4],
  ['M262 0L338 874', 4],
  ['M32 0L10 874', 4],
  ['M170 300L196 874', 4],
  ['M-20 222C120 196 262 300 422 258', 12],
  ['M92 -20C124 200 58 420 140 620C222 820 262 820 240 900', 12],
  ['M-20 650C140 600 300 706 422 566', 9],
  [
    'M370 372C370 407.346 341.346 436 306 436C270.654 436 242 407.346 242 372C242 336.654 270.654 308 306 308C341.346 308 370 336.654 370 372Z',
    8,
  ],
];

/**
 * The brand screens' background: the brand gradient with a faint street
 * pattern. Sign in, create account and the password reset use the green;
 * the splash passes `variant="splash"` for the blue.
 */
export function BrandBackground({
  children,
  variant = 'brand',
}: {
  children: ReactNode;
  variant?: 'brand' | 'splash';
}) {
  const { gradient, splashGradient } = useTheme();
  return (
    <View className="flex-1">
      <LinearGradient
        colors={variant === 'splash' ? splashGradient : gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 402 874"
        preserveAspectRatio="xMidYMid slice"
        accessible={false}
        pointerEvents="none"
      >
        <G opacity={variant === 'splash' ? 0.14 : 0.08}>
          {blocks.map(([d, opacity]) => (
            <Path key={d.slice(0, 20)} d={d} fill="#FFFFFF" fillOpacity={opacity} />
          ))}
          {streets.map(([d, width]) => (
            <Path
              key={d}
              d={d}
              stroke="#FFFFFF"
              strokeWidth={width}
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </G>
      </Svg>
      {children}
    </View>
  );
}

/** A frosted card on the brand gradient, with a soft neutral shadow. */
export function BrandCard({ children }: { children: ReactNode }) {
  const { glass, shadow } = useTheme();
  return (
    <View
      className="rounded-sheet px-6 pb-6 pt-7"
      style={[{ backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 }, shadow]}
    >
      {children}
    </View>
  );
}
