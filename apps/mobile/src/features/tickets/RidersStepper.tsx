import { MinusIcon, PlusIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { MAX_RIDERS } from './tickets';

/** Riders from 1 to 8, with − and + buttons. An adjustable control for screen readers. */
export function RidersStepper({
  value,
  onChange,
  max = MAX_RIDERS,
}: {
  value: number;
  onChange: (riders: number) => void;
  max?: number;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const step = (by: number) => onChange(Math.min(Math.max(value + by, 1), max));
  const button = (by: number, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={by < 0 ? t('tickets.fewerRiders') : t('tickets.moreRiders')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => step(by)}
      hitSlop={6}
      className={`h-9 w-9 items-center justify-center rounded-full bg-surface ${disabled ? 'opacity-40' : ''}`}
    >
      {by < 0 ? (
        <MinusIcon size={16} weight="bold" color={colors.text} />
      ) : (
        <PlusIcon size={16} weight="bold" color={colors.text} />
      )}
    </Pressable>
  );

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={t('tickets.riders')}
      accessibilityValue={{
        min: 1,
        max,
        now: value,
        text: t('tickets.ridersCount', { count: value }),
      }}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      className="flex-row items-center rounded-full bg-field p-1"
      style={{ gap: 4 }}
    >
      {button(-1, value <= 1)}
      <Text weight="black" className="w-8 text-center text-base">
        {value}
      </Text>
      {button(1, value >= max)}
    </View>
  );
}
