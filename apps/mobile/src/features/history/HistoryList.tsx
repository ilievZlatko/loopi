import type { Order } from '@loopi/api-client';
import { router } from 'expo-router';
import { CaretRightIcon, ReceiptIcon, TicketIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { EmptyState } from '@/design/components/EmptyState';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useProductText } from '@/features/tickets/ProductIcon';
import { formatPrice } from '@/features/tickets/tickets';

import { formatPaidAt, groupByMonth } from './history';
import { useOrders } from './queries';

/** "1 hour × 3 riders", or just "Week" for one rider. */
export function useOrderTitle() {
  const { t } = useTranslation();
  const productText = useProductText();
  return (order: Order) => {
    const { name } = productText(order.product_code);
    return order.riders > 1 ? t('history.orderTitle', { name, count: order.riders }) : name;
  };
}

/** History (screen 24): purchases grouped by month, each opening its receipt. */
export function HistoryList() {
  const { t, i18n } = useTranslation();
  const { colors, shadow } = useTheme();
  const orders = useOrders();
  const title = useOrderTitle();

  if (orders.isPending) return <ActivityIndicator className="mt-6" color={colors.textMuted} />;
  if (orders.isError) {
    const offline = orders.error instanceof ApiException && orders.error.code === 'offline';
    return (
      <View className="items-center rounded-card bg-surface p-5" style={[shadow, { gap: 12 }]}>
        <Text className="text-center text-[15px] text-text-muted">
          {t(offline ? 'errors.offline' : 'history.loadError')}
        </Text>
        <Button variant="quiet" label={t('common.retry')} onPress={() => orders.refetch()} />
      </View>
    );
  }
  const months = groupByMonth(orders.data, i18n.language);
  if (months.length === 0) {
    return (
      <View className="mt-16">
        <EmptyState
          icon={ReceiptIcon}
          title={t('history.emptyTitle')}
          body={t('history.emptyBody')}
        />
      </View>
    );
  }

  return (
    <View style={{ gap: 20 }}>
      {months.map((month) => (
        <View key={month.key} style={{ gap: 10 }}>
          <View className="flex-row items-baseline justify-between px-1">
            <Text weight="bold" accessibilityRole="header" className="text-[17px]">
              {month.title}
            </Text>
            <Text className="text-[15px] text-text-muted">
              {formatPrice(month.totalCents, i18n.language)}
            </Text>
          </View>
          <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
            {month.orders.map((order, i) => {
              const when = formatPaidAt(order.paid_at, i18n.language, t('history.today'));
              const amount = formatPrice(order.total_cents, i18n.language);
              return (
                <Pressable
                  key={order.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${title(order)}, ${when}, ${amount}`}
                  accessibilityHint={t('history.openReceipt')}
                  onPress={() =>
                    router.push({ pathname: '/history/[id]', params: { id: order.id } })
                  }
                  className={`min-h-[64px] flex-row items-center px-4 py-3 active:opacity-70 ${
                    i === 0 ? '' : 'border-t border-line'
                  }`}
                  style={{ gap: 12 }}
                >
                  <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-field">
                    <TicketIcon size={22} color={colors.text} />
                  </View>
                  <View className="flex-1">
                    <Text weight="semibold" className="text-[15px]">
                      {title(order)}
                    </Text>
                    <Text numberOfLines={1} className="text-[13px] text-text-muted">
                      {`${when} · ${order.payment_label}`}
                    </Text>
                  </View>
                  <Text weight="semibold" className="text-[15px]">
                    {amount}
                  </Text>
                  <CaretRightIcon size={16} color={colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
