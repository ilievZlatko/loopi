import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';
import Svg, { Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { OnBrandContext, useTheme } from '../theme';
import { brandBackgrounds, palettes, rgbTriple } from '../tokens';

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

const brandVars = vars(
  Object.fromEntries(
    Object.entries(palettes.brand).map(([name, hex]) => [
      `--color-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      rgbTriple(hex),
    ]),
  ),
);

/**
 * The brand screens' background: misty blue-grey with a lavender glow on the
 * right, a faint chartreuse one on the left and a faint street pattern; in
 * dark mode a deeper, night-time version. Splash, sign in, create account
 * and the password reset use it. Inside, type is white: classes and
 * `useTheme()` take the brand theme. With `backdropOnly` it only paints the
 * background and everything inside keeps the app's own theme (the Tickets
 * tab, so its paper tickets stand out).
 */
export function BrandBackground({
  children,
  backdropOnly = false,
}: {
  children: ReactNode;
  backdropOnly?: boolean;
}) {
  const scheme = useColorScheme();
  const { gradient, locations, glows, pattern } =
    brandBackgrounds[scheme === 'dark' ? 'dark' : 'light'];
  return (
    <OnBrandContext.Provider value={!backdropOnly}>
      <View className="flex-1" style={backdropOnly ? undefined : brandVars}>
        {backdropOnly ? null : <StatusBar style="light" />}
        <LinearGradient
          colors={gradient}
          locations={locations}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Svg
          style={StyleSheet.absoluteFill}
          viewBox="0 0 402 874"
          preserveAspectRatio="xMidYMid slice"
          accessible={false}
          pointerEvents="none"
        >
          <Defs>
            {glows.map((glow, i) => (
              <RadialGradient
                key={glow.color}
                id={`glow-${i}`}
                cx={glow.cx * 402}
                cy={glow.cy * 874}
                r={glow.r * 874}
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0" stopColor={glow.color} stopOpacity={glow.opacity} />
                <Stop offset="1" stopColor={glow.color} stopOpacity={0} />
              </RadialGradient>
            ))}
          </Defs>
          {glows.map((glow, i) => (
            <Rect key={glow.color} width={402} height={874} fill={`url(#glow-${i})`} />
          ))}
          <G opacity={0.06}>
            {blocks.map(([d, opacity]) => (
              <Path key={d.slice(0, 20)} d={d} fill={pattern} fillOpacity={opacity} />
            ))}
            {streets.map(([d, width]) => (
              <Path
                key={d}
                d={d}
                stroke={pattern}
                strokeWidth={width}
                strokeLinecap="round"
                fill="none"
              />
            ))}
          </G>
        </Svg>
        {children}
      </View>
    </OnBrandContext.Provider>
  );
}

/** A frosted grey card on the brand background, see-through with a thin light rim. */
export function BrandCard({ children }: { children: ReactNode }) {
  const { glass } = useTheme();
  return (
    <View
      className="rounded-sheet px-6 pb-6 pt-7"
      style={{ backgroundColor: glass.fill, borderColor: glass.line, borderWidth: 1 }}
    >
      {children}
    </View>
  );
}
