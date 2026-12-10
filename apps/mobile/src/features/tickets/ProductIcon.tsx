import {
  CalendarBlankIcon,
  CalendarDotsIcon,
  ClockIcon,
  type Icon,
  SunHorizonIcon,
  SunIcon,
  TimerIcon,
} from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { lineColors } from '@/design/tokens';
import { useTheme } from '@/design/theme';

const icons: Record<string, Icon> = {
  M30: TimerIcon,
  H1: ClockIcon,
  HALF: SunHorizonIcon,
  DAY: SunIcon,
  WEEK: CalendarDotsIcon,
  MONTH: CalendarBlankIcon,
};

/** `hex` mixed with white, `amount` of the colour (0–1). */
export function tint(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(255 - (255 - c) * amount);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix) as [number, number, number];
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0').toUpperCase()}`;
}

/**
 * Each ticket type's pastel, for the band at the top of its ticket: its line
 * colour at 38%, deeper than the badges' soft tint so it stands off the page.
 * Ink reads on all of them.
 */
const tints: Record<string, string> = {
  M30: tint(lineColors.purple.color, 0.38),
  H1: tint(lineColors.indigo.color, 0.38),
  HALF: tint(lineColors.orange.color, 0.38),
  DAY: tint(lineColors.yellow.color, 0.38),
  WEEK: tint(lineColors.green.color, 0.38),
  MONTH: tint(lineColors.teal.color, 0.38),
};

/** The pastel for a ticket type's band. */
export function productTint(code: string): string {
  return tints[code] ?? tint(lineColors.gray.color, 0.38);
}

/** A ticket type's Duotone icon in a soft lavender circle. */
export function ProductIcon({ code, size = 44 }: { code: string; size?: number }) {
  const { colors } = useTheme();
  const ProductGlyph = icons[code] ?? TimerIcon;
  return (
    <View
      className="items-center justify-center rounded-full bg-primary-soft"
      style={{ width: size, height: size }}
    >
      <ProductGlyph size={size * 0.55} weight="duotone" color={colors.primaryText} />
    </View>
  );
}

/** A ticket type's Duotone icon on its own, small, for beside its name. */
export function ProductGlyph({
  code,
  size = 18,
  color,
}: {
  code: string;
  size?: number;
  color?: string;
}) {
  const { colors } = useTheme();
  const Glyph = icons[code] ?? TimerIcon;
  return <Glyph size={size} weight="duotone" color={color ?? colors.text} />;
}

/** A ticket type's name and what it suits, in the rider's language. */
export function useProductText() {
  const { t } = useTranslation();
  return (code: string) => ({
    name: t(`tickets.product.${code}.name`, { defaultValue: code }),
    suits: t(`tickets.product.${code}.suits`, { defaultValue: '' }),
  });
}
