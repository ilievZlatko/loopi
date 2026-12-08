import { type ReactNode, useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/design/theme';

/**
 * A ring that empties as a ticket runs out, in the look of an Apple
 * Activity ring: a thick, round-ended green arc that brightens towards its
 * end, over a faint track of the same green. Whatever sits inside goes in
 * the middle.
 */
export function CountdownRing({
  size,
  stroke = 8,
  progress,
  children,
}: {
  size: number;
  stroke?: number;
  /** The share of the ticket's time left, 0 to 1. */
  progress: number;
  children?: ReactNode;
}) {
  const { ring } = useTheme();
  const gradient = `ring-${useId().replace(/:/g, '')}`;
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const left = Math.min(1, Math.max(0, progress));
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        <Defs>
          {/* Rotated with the ring, so the arc starts dark at 12 o'clock and brightens clockwise. */}
          <LinearGradient id={gradient} x1="1" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={ring.start} />
            <Stop offset="1" stopColor={ring.end} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={ring.track}
          strokeWidth={stroke}
          fill="none"
        />
        {left > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={`url(#${gradient})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${length} ${length}`}
            strokeDashoffset={length * (1 - left)}
            fill="none"
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}
