import {
  CaretDownIcon,
  CaretRightIcon,
  CaretUpIcon,
  CheckIcon,
  type Icon,
} from 'phosphor-react-native';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Switch, View } from 'react-native';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

/** A card of rows, with a small heading above it. */
export function RowGroup({ title, children }: { title: string; children: ReactNode }) {
  const { shadow } = useTheme();
  return (
    <View className="mb-6">
      <Text weight="extrabold" className="mb-2 ml-1 text-[13px] uppercase text-text-muted">
        {title}
      </Text>
      <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
        {children}
      </View>
    </View>
  );
}

function RowLabel({ icon: RowIcon, label, hint }: { icon: Icon; label: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <>
      <RowIcon size={22} color={colors.text} />
      <View className="flex-1">
        <Text weight="bold" className="text-[15px]">
          {label}
        </Text>
        {hint ? <Text className="mt-0.5 text-[13px] text-text-muted">{hint}</Text> : null}
      </View>
    </>
  );
}

const rowClass = 'min-h-[56px] flex-row items-center px-4 py-3';
const divider = 'border-t border-line';

/** A row that opens another screen or the phone's settings. */
export function LinkRow({
  icon,
  label,
  hint,
  onPress,
  first = false,
}: {
  icon: Icon;
  label: string;
  hint?: string;
  onPress: () => void;
  first?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      className={`${rowClass} active:opacity-70 ${first ? '' : divider}`}
      style={{ gap: 12 }}
    >
      <RowLabel icon={icon} label={label} hint={hint} />
      <CaretRightIcon size={16} color={colors.textMuted} />
    </Pressable>
  );
}

/** A row with an on/off switch. */
export function ToggleRow({
  icon,
  label,
  hint,
  value,
  onChange,
  first = false,
}: {
  icon: Icon;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  first?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className={`${rowClass} ${first ? '' : divider}`} style={{ gap: 12 }}>
      <RowLabel icon={icon} label={label} hint={hint} />
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        // Android draws the off track flat against the card: muted grey keeps it visible.
        trackColor={{
          true: colors.accent,
          false: Platform.OS === 'android' ? colors.textMuted : colors.field,
        }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={colors.field}
      />
    </View>
  );
}

/**
 * A row showing the current choice; tapped, it opens in place to list the
 * options. The chosen one has a tick and bolder text, so it shows without colour.
 */
export function ChoiceRow<T extends string>({
  icon,
  label,
  options,
  value,
  onChange,
  first = false,
}: {
  icon: Icon;
  label: string;
  options: readonly { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (value: T) => void;
  first?: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const Caret = open ? CaretUpIcon : CaretDownIcon;

  return (
    <View className={first ? '' : divider}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${label}, ${current?.label ?? ''}`}
        onPress={() => setOpen((o) => !o)}
        className={`${rowClass} active:opacity-70`}
        style={{ gap: 12 }}
      >
        <RowLabel icon={icon} label={label} />
        <Text className="text-[15px] text-text-muted">{current?.label}</Text>
        <Caret size={16} color={colors.textMuted} />
      </Pressable>
      {open ? (
        <View className="mx-4 mb-3 overflow-hidden rounded-[16px] bg-field">
          {options.map((option, i) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityHint={selected ? t('settings.selected') : undefined}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className={`min-h-[48px] flex-row items-center px-4 py-2 active:opacity-70 ${
                  i === 0 ? '' : divider
                }`}
                style={{ gap: 12 }}
              >
                <View className="flex-1">
                  <Text weight={selected ? 'bold' : 'regular'} className="text-[15px]">
                    {option.label}
                  </Text>
                  {option.hint ? (
                    <Text className="text-[13px] text-text-muted">{option.hint}</Text>
                  ) : null}
                </View>
                {selected ? <CheckIcon size={20} weight="bold" color={colors.text} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}
