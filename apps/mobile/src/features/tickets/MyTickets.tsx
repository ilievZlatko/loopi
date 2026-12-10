import type { Ticket } from '@loopi/api-client';
import { TicketIcon, WarningCircleIcon, WifiSlashIcon } from 'phosphor-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { ProductIcon, useProductText } from './ProductIcon';
import { useActivate, useMyTickets } from './queries';
import { minutesLeft, sortWallet, type TicketStack, timeLeftParts } from './tickets';

/** The clock, ticking every 30 seconds, for time left. */
function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** My tickets (screen 20): active, ready to use, and recent. */
export function MyTickets({ onBuy }: { onBuy: () => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const tickets = useMyTickets();
  const wallet = useMemo(() => sortWallet(tickets.data ?? []), [tickets.data]);

  if (tickets.isPending) {
    return (
      <View style={{ gap: 10 }} accessibilityLabel={t('tickets.loading')}>
        {[0, 1].map((i) => (
          <View key={i} className="h-24 rounded-card bg-surface opacity-60" />
        ))}
      </View>
    );
  }

  if (tickets.isError) {
    const offline = tickets.error instanceof ApiException && tickets.error.code === 'offline';
    const Glyph = offline ? WifiSlashIcon : WarningCircleIcon;
    return (
      <View className="items-center rounded-card bg-surface p-6">
        <Glyph size={32} weight="duotone" color={colors.primaryText} />
        <Text weight="extrabold" className="mt-3 text-center text-base">
          {offline ? t('tickets.offlineTitle') : t('tickets.loadErrorTitle')}
        </Text>
        <Text className="mb-4 mt-1 text-center text-[14px] text-text-muted">
          {offline ? t('tickets.offlineBody') : t('tickets.loadErrorBody')}
        </Text>
        <Button label={t('common.retry')} variant="quiet" onPress={() => void tickets.refetch()} />
      </View>
    );
  }

  const { active, ready, recent } = wallet;
  if (active.length + ready.length + recent.length === 0) {
    return (
      <View className="items-center rounded-card bg-surface px-6 py-8">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-soft">
          <TicketIcon size={40} weight="duotone" color={colors.primaryText} />
        </View>
        <Text weight="black" accessibilityRole="header" className="mt-5 text-center text-xl">
          {t('tickets.emptyTitle')}
        </Text>
        <Text className="mb-5 mt-2 text-center text-[15px] leading-[21px] text-text-muted">
          {t('tickets.emptyBody')}
        </Text>
        <Button label={t('tickets.buyTicket')} onPress={onBuy} />
      </View>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      {active.length > 0 ? <Section title={t('tickets.activeSection')} /> : null}
      {active.map((stack) => (
        <ActiveCard key={stack.orderId} stack={stack} />
      ))}
      {ready.length > 0 ? <Section title={t('tickets.readySection')} /> : null}
      {ready.map((stack) => (
        <ReadyCard key={stack.orderId} stack={stack} />
      ))}
      {recent.length > 0 ? <Section title={t('tickets.recentSection')} /> : null}
      {recent.map((ticket) => (
        <RecentRow key={ticket.id} ticket={ticket} />
      ))}
    </View>
  );
}

function Section({ title }: { title: string }) {
  return (
    <Text
      weight="extrabold"
      accessibilityRole="header"
      className="ml-1 mt-3 text-[13px] uppercase text-text-muted"
    >
      {title}
    </Text>
  );
}

function ActiveCard({ stack }: { stack: TicketStack }) {
  const { t } = useTranslation();
  const { shadow } = useTheme();
  const now = useNow();
  const { name } = useProductText()(stack.productCode);
  const count = stack.tickets.length;
  const left = timeLeftParts(minutesLeft(stack.tickets[0]!.valid_until!, now));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('wallet.qrLabel')}
      onPress={() => router.push('/active-ticket')}
      className="flex-row items-center rounded-card border-2 border-primary bg-surface p-4 active:opacity-90"
      style={[shadow, { gap: 12 }]}
    >
      <ProductIcon code={stack.productCode} />
      <View className="flex-1">
        <Text weight="extrabold" className="text-base">
          {name}
        </Text>
        <Text weight="semibold" className="text-[13px] text-text-muted">
          {t(`tickets.left.${left.unit}`, { count: left.count })}
          {count > 1 ? ` · ${t('tickets.ridersCount', { count })}` : ''}
        </Text>
      </View>
      <View className="rounded-full bg-primary px-3 py-1">
        <Text weight="extrabold" className="text-[12px] text-ink">
          {t('tickets.activeTag')}
        </Text>
      </View>
    </Pressable>
  );
}

function ReadyCard({ stack }: { stack: TicketStack }) {
  const { t } = useTranslation();
  const { shadow } = useTheme();
  const activate = useActivate();
  const { name } = useProductText()(stack.productCode);
  const count = stack.tickets.length;
  const failure =
    activate.error instanceof ApiException ? activate.error.code : activate.error ? 'unknown' : '';

  const confirm = () =>
    Alert.alert(t('tickets.activateTitle', { count }), t('tickets.activateBody', { name, count }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tickets.activate'),
        onPress: () => activate.mutate(stack.tickets[0]!.id),
      },
    ]);

  return (
    <View className="rounded-card bg-surface p-4" style={[shadow, { gap: 12 }]}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <ProductIcon code={stack.productCode} />
        <View className="flex-1">
          <Text weight="extrabold" className="text-base">
            {name}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('tickets.readyNotActive')}
          </Text>
        </View>
        {count > 1 ? (
          <View className="rounded-full bg-field px-3 py-1">
            <Text weight="black" className="text-sm">
              × {count}
            </Text>
          </View>
        ) : null}
      </View>
      {failure ? (
        <Text weight="semibold" accessibilityRole="alert" className="text-[13px] text-danger">
          {t(`tickets.error.${failure}`, { defaultValue: t('tickets.error.unknown') })}
        </Text>
      ) : null}
      <Button
        label={count > 1 ? t('tickets.activateGroup', { count }) : t('tickets.activate')}
        variant="positive"
        loading={activate.isPending}
        onPress={confirm}
      />
    </View>
  );
}

function RecentRow({ ticket }: { ticket: Ticket }) {
  const { t } = useTranslation();
  const { name } = useProductText()(ticket.product_code);
  return (
    <View
      className="flex-row items-center rounded-card bg-surface p-4 opacity-60"
      style={{ gap: 12 }}
    >
      <ProductIcon code={ticket.product_code} size={36} />
      <Text weight="bold" className="flex-1 text-[15px]">
        {name}
      </Text>
      <View className="rounded-full bg-field px-3 py-1">
        <Text weight="bold" className="text-[12px] text-text-muted">
          {ticket.activated_at ? t('tickets.usedTag') : t('tickets.expiredTag')}
        </Text>
      </View>
    </View>
  );
}
