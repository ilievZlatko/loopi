import {
  BusIcon,
  CalendarBlankIcon,
  EnvelopeIcon,
  HouseIcon,
  MapPinIcon,
  TicketIcon,
  XIcon,
} from 'phosphor-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Card } from '@/design/components/Card';
import { Chip } from '@/design/components/Chip';
import { EmptyState } from '@/design/components/EmptyState';
import { ErrorState } from '@/design/components/ErrorState';
import { GlassSurface } from '@/design/components/GlassSurface';
import { IconButton } from '@/design/components/IconButton';
import { Segmented } from '@/design/components/Segmented';
import { Skeleton } from '@/design/components/Skeleton';
import { Text } from '@/design/components/Text';
import { TextField } from '@/design/components/TextField';
import { haptic } from '@/design/haptics';
import { useTheme } from '@/design/theme';
import { lineColors } from '@/design/tokens';
import { LineNumberBadge } from '@/features/plan/LineBadge';

// A developer screen, never shown to riders: its words are not translated.

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Text weight="black" accessibilityRole="header" className="text-xl">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <View className="flex-row flex-wrap items-center" style={{ gap: 8 }}>
      {children}
    </View>
  );
}

const SWATCHES = [
  'primary',
  'primaryText',
  'primarySoft',
  'accent',
  'cta',
  'coral',
  'danger',
  'text',
  'textMuted',
  'bg',
  'surface',
  'field',
  'line',
] as const;

/**
 * Every shared component in one scroll (plan, phase 1), in the current
 * theme and language: switch the phone to dark mode to check the other.
 */
export function Gallery({ onClose }: { onClose: () => void }) {
  const { colors } = useTheme();
  const [chip, setChip] = useState<'all' | 'bus' | 'trolleybus'>('all');
  const [place, setPlace] = useState<'home' | 'other'>('home');
  const [view, setView] = useState<'buy' | 'mine'>('buy');
  const [text, setText] = useState('');

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <View className="flex-row items-center px-4 pb-2 pt-2" style={{ gap: 12 }}>
        <Text weight="black" accessibilityRole="header" className="flex-1 text-[28px]">
          Components
        </Text>
        <IconButton icon={XIcon} label="Close" onPress={onClose} />
      </View>
      <ScrollView contentContainerClassName="px-4 pb-16" contentContainerStyle={{ gap: 28 }}>
        <Section title="Colours">
          <Row>
            {SWATCHES.map((name) => (
              <View key={name} className="items-center" style={{ width: 72, gap: 4 }}>
                <View
                  className="h-12 w-12 rounded-tile border border-line"
                  style={{ backgroundColor: colors[name] }}
                />
                <Text className="text-center text-[11px] text-text-muted">{name}</Text>
              </View>
            ))}
          </Row>
        </Section>

        <Section title="Type">
          <Text weight="light" className="text-[34px]">
            Light 34 · 12:45
          </Text>
          <Text weight="black" className="text-2xl">
            Black 24, screen titles
          </Text>
          <Text weight="extrabold" className="text-[17px]">
            Extrabold 17, card titles
          </Text>
          <Text weight="semibold" className="text-[15px]">
            Semibold 15, buttons
          </Text>
          <Text className="text-[15px]">Regular 15, body</Text>
          <Text className="text-[13px] text-text-muted">Regular 13 muted, hints</Text>
        </Section>

        <Section title="Buttons">
          <Button label="Continue" />
          <Button label="Buy and start trip" variant="positive" icon={TicketIcon} />
          <Button label="Not now" variant="quiet" />
          <Row>
            <Button label="Medium" size="medium" />
            <Button label="Small" size="small" variant="quiet" />
          </Row>
          <Row>
            <Button label="Loading" size="medium" loading />
            <Button label="Disabled" size="medium" disabled />
          </Row>
        </Section>

        <Section title="Icon buttons">
          <Row>
            <IconButton icon={XIcon} label="Field" />
            <IconButton icon={XIcon} label="Surface" tone="surface" />
            <IconButton icon={XIcon} label="Small" size="small" />
          </Row>
        </Section>

        <Section title="Chips">
          <Row>
            {(['all', 'bus', 'trolleybus'] as const).map((key) => (
              <Chip
                key={key}
                role="tab"
                label={key}
                selected={chip === key}
                onPress={() => setChip(key)}
              />
            ))}
          </Row>
          <Row>
            {(['all', 'bus', 'trolleybus'] as const).map((key) => (
              <Chip
                key={key}
                tone="field"
                label={key}
                selected={chip === key}
                onPress={() => setChip(key)}
              />
            ))}
          </Row>
          <Row>
            <Chip
              size="medium"
              tone="surface"
              icon={HouseIcon}
              label="Home"
              selected={place === 'home'}
              onPress={() => setPlace('home')}
            />
            <Chip
              size="medium"
              tone="surface"
              icon={MapPinIcon}
              label="Other"
              selected={place === 'other'}
              onPress={() => setPlace('other')}
            />
          </Row>
        </Section>

        <Section title="Segmented">
          <Segmented
            options={[
              { key: 'buy', label: 'Buy' },
              { key: 'mine', label: 'My tickets' },
            ]}
            value={view}
            onChange={setView}
          />
        </Section>

        <Section title="Text field">
          <TextField
            icon={EnvelopeIcon}
            label="Email"
            placeholder="you@example.com"
            value={text}
            onChangeText={setText}
          />
        </Section>

        <Section title="Cards">
          <Card>
            <Text weight="extrabold" className="text-[17px]">
              Raised card
            </Text>
            <Text className="mt-1 text-[14px] text-text-muted">
              The basic surface, padding large.
            </Text>
          </Card>
          <Card tone="flat" padding="medium">
            <Text className="text-[14px]">Flat card, padding medium.</Text>
          </Card>
          <GlassSurface className="rounded-card p-5">
            <Text className="text-[14px]">Glass surface, for cards over the map.</Text>
          </GlassSurface>
        </Section>

        <Section title="Line badges">
          <Row>
            <LineNumberBadge name="7" color={lineColors.red.color} mode="bus" size="sm" />
            <LineNumberBadge name="31A" color={lineColors.blue.color} mode="bus" />
            <LineNumberBadge name="88" color={lineColors.green.color} mode="trolleybus" size="lg" />
          </Row>
        </Section>

        <Section title="Loading">
          <Skeleton rows={2} />
        </Section>

        <Section title="Empty">
          <View className="h-64">
            <EmptyState
              icon={CalendarBlankIcon}
              title="No trips yet"
              body="Your rides show here after your first ticket."
            />
          </View>
        </Section>

        <Section title="Errors">
          <ErrorState
            error={new Error('down')}
            onRetry={() => undefined}
            title="Tickets didn't load"
            body="Something went wrong on our side."
          />
          <ErrorState
            error={new ApiException('offline')}
            onRetry={() => undefined}
            title="Tickets didn't load"
          />
        </Section>

        <Section title="Haptics">
          <Row>
            <Button label="Selection" size="small" variant="quiet" onPress={haptic.selection} />
            <Button
              label="Success"
              size="small"
              variant="quiet"
              icon={BusIcon}
              onPress={haptic.success}
            />
            <Button label="Error" size="small" variant="quiet" onPress={haptic.error} />
          </Row>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
