import { CaretLeftIcon, CaretRightIcon, XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useReduceMotion } from '@/core/preferences';
import { IconButton } from '@/design/components/IconButton';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { addMonths, dayParts, monthWeeks } from './timetable';

// A Monday, for the weekday headings.
const MONDAY = '2026-11-30';

/**
 * A month calendar in a sheet, for a timetable on any day from today (screen
 * 14's calendar button). The chosen day is lavender with bolder ink, today
 * has a dot under its number, earlier days are faded and can't be picked.
 */
export function DatePicker({
  visible,
  value,
  today,
  onPick,
  onClose,
}: {
  visible: boolean;
  value: string;
  today: string;
  onPick: (date: string) => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors, shadow } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const calm = useReduceMotion();
  const [month, setMonth] = useState(value.slice(0, 7));
  const first = today.slice(0, 7);
  const title = new Intl.DateTimeFormat(i18n.language, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-15T12:00:00Z`));
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow', timeZone: 'UTC' }).format(
      new Date(Date.parse(`${MONDAY}T12:00:00Z`) + i * 86_400_000),
    ),
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType={calm ? 'fade' : 'slide'}
      onRequestClose={onClose}
      onShow={() => setMonth(value.slice(0, 7))}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.close')}
        onPress={onClose}
        className="flex-1 justify-end bg-black/30"
      >
        {/* Taps on the card stay on it. */}
        <Pressable
          accessible={false}
          onPress={() => undefined}
          className="rounded-t-sheet bg-surface px-4 pt-4"
          style={[shadow, { paddingBottom: bottom + 16 }]}
        >
          <View className="mb-3 flex-row items-center" style={{ gap: 8 }}>
            <Text weight="black" accessibilityRole="header" className="flex-1 text-xl">
              {t('schedule.pickDate')}
            </Text>
            <IconButton icon={XIcon} label={t('common.close')} onPress={onClose} size="small" />
          </View>

          <View className="mb-2 flex-row items-center">
            <IconButton
              icon={CaretLeftIcon}
              label={t('schedule.previousMonth')}
              onPress={() => setMonth(addMonths(month, -1))}
              disabled={month <= first}
              accessibilityState={{ disabled: month <= first }}
              style={{ opacity: month <= first ? 0.35 : 1 }}
              size="small"
            />
            <Text
              weight="extrabold"
              accessibilityLiveRegion="polite"
              className="flex-1 text-center text-[16px] capitalize"
            >
              {title}
            </Text>
            <IconButton
              icon={CaretRightIcon}
              label={t('schedule.nextMonth')}
              onPress={() => setMonth(addMonths(month, 1))}
              size="small"
            />
          </View>

          <View className="flex-row">
            {weekdays.map((w, i) => (
              <Text
                key={i}
                weight="semibold"
                importantForAccessibility="no"
                className="flex-1 py-1 text-center text-[12px] uppercase text-text-muted"
              >
                {w}
              </Text>
            ))}
          </View>

          {monthWeeks(month).map((week, wi) => (
            <View key={wi} className="flex-row">
              {week.map((day, di) =>
                day ? (
                  <Day
                    key={day}
                    date={day}
                    selected={day === value}
                    isToday={day === today}
                    past={day < today}
                    label={`${new Intl.DateTimeFormat(i18n.language, {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      timeZone: 'UTC',
                    }).format(
                      new Date(`${day}T12:00:00Z`),
                    )}${day === today ? `, ${t('schedule.today')}` : ''}`}
                    dot={colors.text}
                    onPress={() => {
                      onPick(day);
                      onClose();
                    }}
                  />
                ) : (
                  <View key={`e${di}`} className="h-11 flex-1" />
                ),
              )}
            </View>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Day({
  date,
  selected,
  isToday,
  past,
  label,
  dot,
  onPress,
}: {
  date: string;
  selected: boolean;
  isToday: boolean;
  past: boolean;
  label: string;
  dot: string;
  onPress: () => void;
}) {
  const { i18n } = useTranslation();
  const { day } = dayParts(date, i18n.language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: past }}
      disabled={past}
      onPress={onPress}
      className="h-11 flex-1 items-center justify-center"
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-full ${selected ? 'bg-primary' : ''}`}
      >
        <Text
          weight={selected ? 'black' : 'semibold'}
          className={`text-[15px] ${selected ? 'text-ink' : past ? 'text-text-muted opacity-50' : ''}`}
        >
          {day}
        </Text>
        {isToday && !selected ? (
          <View
            className="absolute bottom-1 h-1 w-1 rounded-full"
            style={{ backgroundColor: dot }}
          />
        ) : null}
      </View>
    </Pressable>
  );
}
