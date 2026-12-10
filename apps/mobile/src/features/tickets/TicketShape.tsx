import { type ReactNode, useState } from 'react';
import { View, type ViewProps } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { ticketPath } from './ticket-path';

const RADIUS = 28;
const NOTCH = 10;

/**
 * A card cut like a paper ticket: the main part, a perforated tear line with a
 * round notch bitten out of each end, and the stub. `side` puts the stub on
 * the right (the shop), `bottom` under the main part (My tickets). The card is
 * drawn as one outline, so the notches are real holes and the shadow follows
 * them.
 */
export function TicketShape({
  stub,
  stubSide = 'bottom',
  stubWidth = 92,
  faded = false,
  children,
  style,
  ...props
}: ViewProps & {
  stub: ReactNode;
  stubSide?: 'side' | 'bottom';
  stubWidth?: number;
  faded?: boolean;
}) {
  const { colors, shadow } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mainHeight, setMainHeight] = useState(0);
  const side = stubSide === 'side';
  const tear = side ? size.width - stubWidth : mainHeight;
  const { elevation: _elevation, ...lift } = shadow;

  return (
    <View
      className={`${side ? 'flex-row' : ''} ${faded ? 'opacity-60' : ''}`}
      style={[faded ? undefined : lift, style]}
      onLayout={(e) => setSize(e.nativeEvent.layout)}
      {...props}
    >
      {size.width > 0 && tear > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          style={{ position: 'absolute', left: 0, top: 0 }}
          accessible={false}
        >
          <Path
            d={ticketPath(size.width, size.height, {
              tear,
              side,
              radius: RADIUS,
              notch: NOTCH,
            })}
            fill={colors.surface}
          />
        </Svg>
      ) : null}
      <View
        className={side ? 'flex-1 p-4' : 'p-4'}
        onLayout={side ? undefined : (e) => setMainHeight(e.nativeEvent.layout.height)}
      >
        {children}
      </View>
      <Perforation side={side} />
      <View
        className={side ? 'items-center justify-center px-2 py-4' : 'p-4'}
        style={side ? { width: stubWidth } : undefined}
      >
        {stub}
      </View>
    </View>
  );
}

/** The tear line: a row of dots between the notches. */
function Perforation({ side }: { side: boolean }) {
  if (side) {
    return (
      <View className="justify-between py-5" style={{ width: 2 }}>
        {VERTICAL_DOTS.map((i) => (
          <View key={i} className="h-[3px] w-[2px] rounded-full bg-line" />
        ))}
      </View>
    );
  }
  return (
    <View className="flex-row justify-between px-5" style={{ height: 2 }}>
      {HORIZONTAL_DOTS.map((i) => (
        <View key={i} className="h-[2px] w-[3px] rounded-full bg-line" />
      ))}
    </View>
  );
}

const VERTICAL_DOTS = Array.from({ length: 8 }, (_, i) => i);
const HORIZONTAL_DOTS = Array.from({ length: 24 }, (_, i) => i);

/** One fact on a ticket: a small muted label over its value. */
export function TicketField({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1">
      <Text weight="semibold" className="text-[11px] uppercase text-text-muted">
        {label}
      </Text>
      <Text weight="extrabold" numberOfLines={1} className="mt-0.5 text-[15px]">
        {value}
      </Text>
    </View>
  );
}
