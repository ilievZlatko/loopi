import type { Ticket } from '@loopi/api-client';
import {
  CaretRightIcon,
  QrCodeIcon,
  TicketIcon,
  WarningCircleIcon,
  WifiSlashIcon,
} from 'phosphor-react-native';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';
import { Alert, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { lineColors } from '@/design/tokens';

import { ProductGlyph, productTint, tint, useProductText } from './ProductIcon';
import { useActivate, useMyTickets } from './queries';
import { formatClock } from '@/features/plan/journeys';

import { TicketBand, TicketField, TicketShape } from './TicketShape';
import {
  formatTicketDate,
  minutesLeft,
  sortWallet,
  type TicketStack,
  timeLeftParts,
} from './tickets';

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
    <View style={{ gap: 16 }}>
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
      className="ml-1 mt-3 text-[13px] uppercase tracking-[0.5px]"
    >
      {title}
    </Text>
  );
}

function ActiveCard({ stack }: { stack: TicketStack }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const now = useNow();
  const { name } = useProductText()(stack.productCode);
  const first = stack.tickets[0]!;
  const count = stack.tickets.length;
  const left = timeLeftParts(minutesLeft(first.valid_until!, now));
  const until = formatClock(first.valid_until!, i18n.language);
  const sameDay =
    formatTicketDate(first.valid_until!, i18n.language) ===
    formatTicketDate(now.toISOString(), i18n.language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={t('wallet.qrLabel')}
      onPress={() => router.push('/active-ticket')}
      className="active:opacity-90"
    >
      <TicketShape
        bare
        band={productTint(stack.productCode)}
        stub={
          <View style={{ gap: 14 }}>
            <View className="flex-row" style={{ gap: 12 }}>
              <TicketField
                label={t('tickets.field.timeLeft')}
                value={t(`tickets.amount.${left.unit}`, { count: left.count })}
              />
              <TicketField
                label={t('tickets.field.validUntil')}
                value={
                  sameDay
                    ? until
                    : `${formatTicketDate(first.valid_until!, i18n.language)}, ${until}`
                }
              />
              <TicketField label={t('tickets.field.riders')} value={String(count)} />
            </View>
            <View
              className="flex-row items-center rounded-full bg-field px-4 py-3"
              style={{ gap: 8 }}
            >
              <QrCodeIcon size={20} color={colors.text} />
              <Text weight="bold" className="flex-1 text-[15px]">
                {t('tickets.showQr')}
              </Text>
              <CaretRightIcon size={16} color={colors.textMuted} />
            </View>
          </View>
        }
      >
        <TicketBand
          tag={
            <View className="rounded-full bg-accent px-2.5 py-0.5">
              <Text weight="extrabold" className="text-[10px] text-on-accent">
                {t('tickets.activeTag')}
              </Text>
            </View>
          }
        >
          <TicketTitle code={stack.productCode} name={name} count={count} />
        </TicketBand>
      </TicketShape>
    </Pressable>
  );
}

/** A ticket's name with its type icon, and Group or Personal under it, in ink for the band. */
function TicketTitle({ code, name, count }: { code: string; name: string; count: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="flex-1">
      <View className="flex-row items-center" style={{ gap: 6 }}>
        <ProductGlyph code={code} size={18} color={colors.ink} />
        <Text weight="extrabold" numberOfLines={1} className="text-[19px] text-ink">
          {name}
        </Text>
      </View>
      <Text weight="semibold" className="mt-0.5 text-[13px] text-ink opacity-70">
        {count > 1
          ? `${t('tickets.groupTag')} · ${t('tickets.ridersCount', { count })}`
          : t('tickets.personalTag')}
      </Text>
    </View>
  );
}

function ReadyCard({ stack }: { stack: TicketStack }) {
  const { t, i18n } = useTranslation();
  const activate = useActivate();
  const { name } = useProductText()(stack.productCode);
  const first = stack.tickets[0]!;
  const count = stack.tickets.length;
  const failure =
    activate.error instanceof ApiException ? activate.error.code : activate.error ? 'unknown' : '';

  const confirm = () =>
    Alert.alert(t('tickets.activateTitle', { count }), t('tickets.activateBody', { name, count }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tickets.activate'),
        onPress: () => activate.mutate(first.id),
      },
    ]);

  return (
    <TicketShape
      bare
      band={productTint(stack.productCode)}
      stub={
        <View style={{ gap: 14 }}>
          <View className="flex-row" style={{ gap: 12 }}>
            <TicketField label={t('tickets.field.riders')} value={String(count)} />
            <TicketField
              label={t('tickets.field.bought')}
              value={formatTicketDate(first.created_at, i18n.language)}
            />
            <TicketField
              label={t('tickets.field.useBy')}
              value={formatTicketDate(first.ready_until, i18n.language)}
            />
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
      }
    >
      <TicketBand tag={t('tickets.readyTag')}>
        <TicketTitle code={stack.productCode} name={name} count={count} />
      </TicketBand>
    </TicketShape>
  );
}

function RecentRow({ ticket }: { ticket: Ticket }) {
  const { t, i18n } = useTranslation();
  const { name } = useProductText()(ticket.product_code);
  const used = ticket.activated_at !== null;
  const date = formatTicketDate(ticket.valid_until ?? ticket.ready_until, i18n.language);
  return (
    <TicketShape
      faded
      bare
      band={tint(lineColors.gray.color, 0.6)}
      stub={
        <Text weight="semibold" className="text-[13px] text-text-muted">
          {used ? t('tickets.usedOn', { date }) : t('tickets.expiredOn', { date })}
        </Text>
      }
    >
      <TicketBand
        busSize={40}
        tag={
          <View
            className="rounded-full border border-ink px-2.5 py-0.5"
            style={{ transform: [{ rotate: '-6deg' }] }}
          >
            <Text weight="black" className="text-[10px] uppercase tracking-[1px] text-ink">
              {used ? t('tickets.usedTag') : t('tickets.expiredTag')}
            </Text>
          </View>
        }
      >
        <TicketTitle code={ticket.product_code} name={name} count={1} />
      </TicketBand>
    </TicketShape>
  );
}
