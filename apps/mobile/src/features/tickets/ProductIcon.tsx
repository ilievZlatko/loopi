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

import { useTheme } from '@/design/theme';

const icons: Record<string, Icon> = {
  M30: TimerIcon,
  H1: ClockIcon,
  HALF: SunHorizonIcon,
  DAY: SunIcon,
  WEEK: CalendarDotsIcon,
  MONTH: CalendarBlankIcon,
};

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
export function ProductGlyph({ code, size = 18 }: { code: string; size?: number }) {
  const { colors } = useTheme();
  const Glyph = icons[code] ?? TimerIcon;
  return <Glyph size={size} weight="duotone" color={colors.primaryText} />;
}

/** A ticket type's name and what it suits, in the rider's language. */
export function useProductText() {
  const { t } = useTranslation();
  return (code: string) => ({
    name: t(`tickets.product.${code}.name`, { defaultValue: code }),
    suits: t(`tickets.product.${code}.suits`, { defaultValue: '' }),
  });
}
