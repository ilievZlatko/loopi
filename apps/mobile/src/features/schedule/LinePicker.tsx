import { router } from 'expo-router';
import {
  CaretRightIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  XCircleIcon,
} from 'phosphor-react-native';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontFor, Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { LineNumberBadge } from '@/features/plan/LineBadge';
import { useStops } from '@/features/plan/queries';
import type { Stop } from '@/features/plan/stops';
import { useTabBottomSpace } from '@/features/wallet/pill';

import { LoadError, Skeleton } from './parts';
import { useLines } from './queries';
import { filterLines, filterStops, type LineSummary, type ModeFilter } from './timetable';

const inputFont = fontFor('regular');

/** The Schedule tab's first screen (13): search, mode chips and every line. */
export function LinePicker() {
  const { t } = useTranslation();
  const bottomSpace = useTabBottomSpace();
  const lines = useLines();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<ModeFilter>('all');
  const shown = useMemo(() => filterLines(lines.data ?? [], text, mode), [lines.data, text, mode]);
  const stops = useStops();
  const stopMatches = useMemo(() => filterStops(stops.data ?? [], text), [stops.data, text]);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.schedule')}
        </Text>
        <SearchField value={text} onChange={setText} />
        <ModeChips value={mode} onChange={setMode} />

        {stopMatches.length > 0 ? (
          <>
            <Text weight="black" accessibilityRole="header" className="mb-2 mt-5 text-xl">
              {t('schedule.stops')}
            </Text>
            <StopList stops={stopMatches} />
          </>
        ) : null}

        {lines.isSuccess && shown.length === 0 && stopMatches.length > 0 ? null : (
          <Text weight="black" accessibilityRole="header" className="mb-2 mt-5 text-xl">
            {text.trim() ? t('schedule.lines') : t('schedule.allLines')}
          </Text>
        )}
        {lines.isPending ? (
          <Skeleton rows={6} />
        ) : lines.isError && !lines.data ? (
          <LoadError error={lines.error} onRetry={() => void lines.refetch()} />
        ) : shown.length === 0 && stopMatches.length > 0 ? null : shown.length === 0 ? (
          <Text className="px-1 py-6 text-center text-[15px] text-text-muted">
            {t('schedule.noMatch')}
          </Text>
        ) : (
          <LineList lines={shown} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  return (
    <View
      className="h-12 flex-row items-center rounded-full bg-surface px-4"
      style={[shadow, { gap: 8 }]}
    >
      <MagnifyingGlassIcon size={20} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={t('schedule.search')}
        accessibilityLabel={t('schedule.search')}
        placeholderTextColor={colors.textMuted}
        autoCorrect={false}
        returnKeyType="search"
        className={`h-full flex-1 ${inputFont.className} text-[16px] text-text`}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('schedule.clearSearch')}
          onPress={() => onChange('')}
          hitSlop={10}
        >
          <XCircleIcon size={20} weight="fill" color={colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function ModeChips({ value, onChange }: { value: ModeFilter; onChange: (m: ModeFilter) => void }) {
  const { t } = useTranslation();
  const modes: { key: ModeFilter; label: string }[] = [
    { key: 'all', label: t('schedule.all') },
    { key: 'bus', label: t('schedule.bus') },
    { key: 'trolleybus', label: t('schedule.trolleybus') },
  ];
  return (
    <View accessibilityRole="tablist" className="mt-3 flex-row" style={{ gap: 6 }}>
      {modes.map((m) => {
        const selected = m.key === value;
        return (
          <Pressable
            key={m.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(m.key)}
            className={`h-9 justify-center rounded-full px-4 ${selected ? 'bg-primary' : ''}`}
          >
            <Text
              weight={selected ? 'extrabold' : 'semibold'}
              className={`text-[14px] ${selected ? 'text-ink' : 'text-text-muted'}`}
            >
              {m.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Stops matching the search; each opens on the map with its departures (15). */
function StopList({ stops }: { stops: Stop[] }) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  return (
    <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
      {stops.map((stop, i) => (
        <Pressable
          key={stop.id}
          accessibilityRole="button"
          accessibilityLabel={t('schedule.stopRow', { name: stop.name })}
          onPress={() => router.navigate({ pathname: '/', params: { stop: stop.id } })}
          className={`flex-row items-center px-4 py-3 active:opacity-70 ${
            i > 0 ? 'border-t border-line' : ''
          }`}
          style={{ gap: 12 }}
        >
          <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-primary-soft">
            <MapPinIcon size={20} weight="duotone" color={colors.primaryText} />
          </View>
          <View className="flex-1">
            <Text weight="extrabold" className="text-[16px]" numberOfLines={2}>
              {stop.name}
            </Text>
            <Text className="mt-0.5 text-[13px] text-text-muted">{t('schedule.stopOnMap')}</Text>
          </View>
          <CaretRightIcon size={18} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}

function LineList({ lines }: { lines: LineSummary[] }) {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  return (
    <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
      {lines.map((line, i) => (
        <Pressable
          key={line.id}
          accessibilityRole="button"
          accessibilityLabel={t('schedule.lineRow', {
            line: line.name,
            from: line.from,
            to: line.to,
            mode: t(line.mode === 'trolleybus' ? 'schedule.trolleybus' : 'schedule.bus'),
          })}
          onPress={() => router.push({ pathname: '/schedule/line/[id]', params: { id: line.id } })}
          className={`flex-row items-center px-4 py-3 active:opacity-70 ${
            i > 0 ? 'border-t border-line' : ''
          }`}
          style={{ gap: 12 }}
        >
          {/* One width for every badge, wide enough for "209Б", so the names line up. */}
          <View className="w-[80px]">
            <LineNumberBadge name={line.name} color={line.color} mode={line.mode} size="lg" fill />
          </View>
          <View className="flex-1">
            <Text weight="extrabold" className="text-[16px]" numberOfLines={2}>
              {line.from} – {line.to}
            </Text>
            <Text className="mt-0.5 text-[13px] text-text-muted">
              {t(line.mode === 'trolleybus' ? 'schedule.trolleybus' : 'schedule.bus')}
            </Text>
          </View>
          <CaretRightIcon size={18} color={colors.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}
