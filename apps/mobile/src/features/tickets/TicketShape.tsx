import { type ReactNode, useId, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { ClipPath, Defs, Path, Rect } from 'react-native-svg';

import { BusLogo } from '@/design/components/BusLogo';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { ticketsPage } from '@/design/tokens';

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
  bare = false,
  band,
  children,
  style,
  ...props
}: ViewProps & {
  stub: ReactNode;
  stubSide?: 'side' | 'bottom';
  stubWidth?: number;
  faded?: boolean;
  /** No padding round the main part, for a band that runs to the edges. */
  bare?: boolean;
  /** Colour for the whole main part, cut to the ticket's outline (bottom stub only). */
  band?: string;
}) {
  const { scheme, paperShadow } = useTheme();
  const page = ticketsPage[scheme === 'dark' ? 'dark' : 'light'];
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [mainHeight, setMainHeight] = useState(0);
  const side = stubSide === 'side';
  const tear = side ? size.width - stubWidth : mainHeight;
  const { elevation: _elevation, ...lift } = paperShadow;
  const clipId = `ticket-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const outline =
    size.width > 0 && tear > 0
      ? ticketPath(size.width, size.height, {
          tear,
          side,
          radius: RADIUS,
          notch: NOTCH,
          scoop: true,
        })
      : '';

  return (
    <View
      // A used ticket is faded but keeps its shadow, so it still stands off the page.
      className={`${side ? 'flex-row' : ''} ${faded ? 'opacity-75' : ''}`}
      style={[lift, style]}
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
            d={outline}
            fill={page.paper}
            stroke={page.rim}
            strokeWidth={StyleSheet.hairlineWidth * 2}
          />
          {band && !side ? (
            <>
              <Defs>
                <ClipPath id={clipId}>
                  <Path d={outline} />
                </ClipPath>
              </Defs>
              <Rect
                x={0}
                y={0}
                width={size.width}
                height={tear}
                fill={band}
                clipPath={`url(#${clipId})`}
              />
            </>
          ) : null}
        </Svg>
      ) : null}
      <View
        className={side ? `flex-1 ${bare ? '' : 'p-4'}` : bare ? '' : 'p-4'}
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

/**
 * The coloured top of a ticket, like the printed header of a paper one: a
 * small "LOOPI · VARNA" line and a tag over the big Loopi bus, in ink. Put it
 * in a TicketShape with `band` set to the ticket type's pastel.
 */
export function TicketBand({
  tag,
  busSize = 56,
  children,
}: {
  /** A word for the white pill on the right, or your own pill. */
  tag?: ReactNode;
  busSize?: number;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="px-4 pb-5 pt-3">
      <View className="flex-row items-center justify-between">
        <Text weight="black" className="text-[10px] tracking-[1.5px] text-ink" accessible={false}>
          {t('tickets.ticketHeader')}
        </Text>
        {typeof tag === 'string' ? (
          <View
            className="rounded-full px-2 py-0.5"
            style={{ backgroundColor: 'rgba(255,255,255,0.6)' }}
          >
            <Text weight="bold" className="text-[10px] text-ink">
              {tag}
            </Text>
          </View>
        ) : (
          tag
        )}
      </View>
      <View
        className={`mt-2 flex-row items-center ${children ? '' : 'justify-center'}`}
        style={{ gap: 12 }}
      >
        <BusLogo size={busSize} color={colors.ink} />
        {children}
      </View>
    </View>
  );
}
