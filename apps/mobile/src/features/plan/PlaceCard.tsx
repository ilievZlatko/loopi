import {
  ArrowRightIcon,
  ArrowsDownUpIcon,
  MapPinIcon,
  NavigationArrowIcon,
  XIcon,
} from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { FrostedSurface } from '@/design/components/Frosted';
import { radius } from '@/design/tokens';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import type { Field } from './trip-store';

/**
 * The A and B fields floating over the map (screen 6). Tapping one opens
 * place search (screen 7).
 */
export function PlaceCard({
  fromLabel,
  fromIsCurrent,
  toLabel,
  onField,
  onSwap,
}: {
  /** Undefined until there's a start. */
  fromLabel?: string;
  fromIsCurrent: boolean;
  toLabel?: string;
  onField: (field: Field) => void;
  onSwap: () => void;
}) {
  const { t } = useTranslation();
  const { colors, glassControl } = useTheme();
  const canSwap = fromLabel !== undefined && toLabel !== undefined;
  return (
    <FrostedSurface
      radius={radius.card}
      className="flex-1 flex-row items-center p-3"
      style={{ gap: 10 }}
    >
      <View className="flex-1" style={{ gap: 8 }}>
        <FieldButton
          label={t('plan.from')}
          value={fromLabel ?? t('plan.chooseStart')}
          muted={fromLabel === undefined}
          onPress={() => onField('from')}
          icon={
            fromIsCurrent ? (
              <NavigationArrowIcon size={18} weight="fill" color={colors.primaryText} />
            ) : (
              <MapPinIcon size={18} color={colors.text} />
            )
          }
        />
        <FieldButton
          label={t('plan.to')}
          value={toLabel ?? t('plan.whereTo')}
          muted={toLabel === undefined}
          onPress={() => onField('to')}
          icon={<MapPinIcon size={18} weight="fill" color={colors.text} />}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('plan.swap')}
        accessibilityState={{ disabled: !canSwap }}
        disabled={!canSwap}
        onPress={onSwap}
        className={`h-11 w-11 items-center justify-center rounded-full ${canSwap ? '' : 'opacity-50'}`}
        style={{ backgroundColor: glassControl }}
      >
        <ArrowsDownUpIcon size={20} color={colors.text} />
      </Pressable>
    </FrostedSurface>
  );
}

function FieldButton({
  label,
  value,
  muted,
  icon,
  onPress,
}: {
  label: string;
  value: string;
  muted?: boolean;
  icon: React.ReactNode;
  onPress: () => void;
}) {
  const { glassControl } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      className="h-14 flex-row items-center rounded-field px-3.5 active:opacity-70"
      style={{ gap: 10, backgroundColor: glassControl }}
    >
      {icon}
      <View className="flex-1">
        <Text weight="bold" className="text-[11px] uppercase tracking-wide text-text-muted">
          {label}
        </Text>
        <Text
          weight="extrabold"
          numberOfLines={1}
          className={`text-base ${muted ? 'text-text-muted' : ''}`}
        >
          {value}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * The A and B card collapsed to one line once routes show (screen 9):
 * "My location → Sea Garden". Tap to edit B, swap, or close to start over.
 */
export function RouteSummary({
  fromLabel,
  toLabel,
  onEdit,
  onSwap,
  onClose,
}: {
  fromLabel: string;
  toLabel: string;
  onEdit: () => void;
  onSwap: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { colors, glassControl } = useTheme();
  const round = 'h-10 w-10 items-center justify-center rounded-full';
  const roundStyle = { backgroundColor: glassControl };
  return (
    <FrostedSurface
      radius={999}
      className="flex-1 flex-row items-center py-1.5 pl-1.5 pr-1.5"
      style={{ gap: 6 }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('plan.closeRoutes')}
        onPress={onClose}
        className={round}
        style={roundStyle}
      >
        <XIcon size={18} color={colors.text} />
      </Pressable>
      <Pressable
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={t('plan.editRoute', { from: fromLabel, to: toLabel })}
        onPress={onEdit}
        className="h-10 flex-1 flex-row items-center"
        style={{ gap: 6 }}
      >
        <Text weight="bold" numberOfLines={1} className="shrink text-[15px] text-text-muted">
          {fromLabel}
        </Text>
        <ArrowRightIcon size={14} color={colors.textMuted} />
        <Text weight="extrabold" numberOfLines={1} className="shrink text-[15px]">
          {toLabel}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('plan.swap')}
        onPress={onSwap}
        className={round}
        style={roundStyle}
      >
        <ArrowsDownUpIcon size={18} color={colors.text} />
      </Pressable>
    </FrostedSurface>
  );
}
