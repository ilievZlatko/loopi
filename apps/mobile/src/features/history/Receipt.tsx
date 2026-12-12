import { router } from 'expo-router';
import {
  CaretRightIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  TicketIcon,
} from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { formatClock } from '@/features/plan/journeys';
import { useProducts } from '@/features/tickets/queries';
import { formatPrice, formatTicketDate } from '@/features/tickets/tickets';

import { useOrderTitle } from './HistoryList';
import { useEmailReceipt, useOrders } from './queries';

/** Receipt (screen 24b): one purchase in full, with email and a way to its tickets. */
export function Receipt({ orderId }: { orderId: string }) {
  const { t, i18n } = useTranslation();
  const { colors, shadow } = useTheme();
  const orders = useOrders();
  const products = useProducts();
  const title = useOrderTitle();
  const email = useEmailReceipt();
  const { user } = useSession();
  const order = orders.data?.find((o) => o.id === orderId);

  if (orders.isPending) return <ActivityIndicator className="mt-6" color={colors.textMuted} />;
  if (!order) {
    return (
      <View className="items-center rounded-card bg-surface p-5" style={[shadow, { gap: 12 }]}>
        <Text className="text-center text-[15px] text-text-muted">
          {t(orders.isError ? 'history.loadError' : 'history.notFound')}
        </Text>
        {orders.isError ? (
          <Button variant="quiet" label={t('common.retry')} onPress={() => orders.refetch()} />
        ) : null}
      </View>
    );
  }

  const price = (cents: number) => formatPrice(cents, i18n.language);
  const paid = `${formatTicketDate(order.paid_at, i18n.language)}, ${formatClock(order.paid_at, i18n.language)}`;
  const group = products.data?.find((p) => p.code === order.product_code)?.group;
  const emailCode = email.error instanceof ApiException ? email.error.code : undefined;
  const emailNote = email.isSuccess
    ? t('history.emailSent', { email: user?.email ?? '' })
    : emailCode === 'offline'
      ? t('errors.offline')
      : emailCode === 'no_email'
        ? t('history.noEmail')
        : emailCode === 'rate_limited'
          ? t('errors.rateLimited', { seconds: 60 })
          : email.isError
            ? t('history.emailError')
            : null;

  return (
    <View style={{ gap: 16 }}>
      <View className="rounded-card bg-surface p-5" style={shadow}>
        <View className="items-center" style={{ gap: 6 }}>
          <View className="h-14 w-14 items-center justify-center rounded-[16px] bg-primary-soft">
            <TicketIcon size={28} weight="duotone" color={colors.primaryText} />
          </View>
          <Text weight="light" className="mt-1 text-[40px]">
            {price(order.total_cents)}
          </Text>
          <View className="flex-row items-center" style={{ gap: 6 }}>
            <CheckCircleIcon size={16} weight="fill" color={colors.primaryText} />
            <Text className="text-[13px] text-text-muted">
              {t('history.paidOn', { date: paid })}
            </Text>
          </View>
        </View>

        <Divider />
        <Line label={title(order)}>{price(order.unit_price_cents * order.riders)}</Line>
        {group !== undefined ? (
          <Line label={t('history.ticketType')}>
            {group ? t('tickets.groupTag') : t('tickets.personalTag')}
          </Line>
        ) : null}
        <Divider />
        <View className="flex-row items-center justify-between py-1.5">
          <Text weight="semibold" className="text-[17px]">
            {t('tickets.total')}
          </Text>
          <Text weight="semibold" className="text-[22px]">
            {price(order.total_cents)}
          </Text>
        </View>
        <Divider />
        <Line label={t('history.paidWith')}>{order.payment_label}</Line>
        <Line label={t('history.order')}>{order.number}</Line>
      </View>

      <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
        <LinkRow
          icon={
            email.isPending ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <EnvelopeSimpleIcon size={20} color={colors.text} />
            )
          }
          label={t('history.emailReceipt')}
          disabled={email.isPending}
          onPress={() => email.mutate(order.id)}
        />
        <LinkRow
          border
          icon={<TicketIcon size={20} color={colors.text} />}
          label={t('history.seeTickets')}
          onPress={() => router.navigate({ pathname: '/tickets', params: { view: 'mine' } })}
        />
      </View>
      {emailNote ? (
        <Text accessibilityLiveRegion="polite" className="px-1 text-[13px] text-text-muted">
          {emailNote}
        </Text>
      ) : null}
      <Text className="px-1 text-[13px] leading-[18px] text-text-muted">
        {t('tickets.testNote')}
      </Text>
    </View>
  );
}

function Divider() {
  return <View className="my-3 h-px bg-line" />;
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between py-1.5" style={{ gap: 12 }}>
      <Text className="flex-1 text-[15px] text-text-muted">{label}</Text>
      <Text className="text-[15px]">{children}</Text>
    </View>
  );
}

function LinkRow({
  icon,
  label,
  border = false,
  disabled,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  border?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-[60px] flex-row items-center px-4 py-3 active:opacity-70 ${
        border ? 'border-t border-line' : ''
      }`}
      style={{ gap: 12 }}
    >
      <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-field">{icon}</View>
      <Text weight="semibold" className="flex-1 text-[15px]">
        {label}
      </Text>
      <CaretRightIcon size={16} color={colors.textMuted} />
    </Pressable>
  );
}
