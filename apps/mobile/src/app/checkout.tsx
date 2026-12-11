import { router, useLocalSearchParams } from 'expo-router';
import { WarningCircleIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/design/components/Button';
import { EmptyState } from '@/design/components/EmptyState';
import { useTheme } from '@/design/theme';
import { useTrip } from '@/features/plan/trip-store';
import { Checkout } from '@/features/tickets/Checkout';
import { useMyTickets, useProducts } from '@/features/tickets/queries';
import { ownRideUntil } from '@/features/tickets/tickets';

/** Screens 17 to 19: riders and options, checkout and success. Opened from a route, buying starts the trip. */
export default function CheckoutScreen() {
  const {
    product: code,
    riders,
    trip,
    activate,
  } = useLocalSearchParams<{
    product?: string;
    riders?: string;
    trip?: string;
    activate?: string;
  }>();
  const { t } = useTranslation();
  const { colors, sheet } = useTheme();
  const products = useProducts();
  const product = products.data?.find((p) => p.code === code);
  const held = useMyTickets().data;

  return (
    <SafeAreaView
      className="flex-1"
      edges={['top', 'bottom']}
      style={{ backgroundColor: sheet.fill }}
    >
      {product ? (
        <Checkout
          product={product}
          initialRiders={Number(riders) || 1}
          activateNow={activate === '1'}
          ownRideUntil={held ? ownRideUntil(held, new Date()) : null}
          // Bought from a route: the trip starts, so the map shows it once this closes.
          onBought={trip === '1' ? () => useTrip.getState().startBought() : undefined}
          onClose={() => router.back()}
          onViewTickets={() => {
            router.back();
            router.navigate({ pathname: '/tickets', params: { view: 'mine' } });
          }}
        />
      ) : products.isPending ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={colors.textMuted} />
        </View>
      ) : (
        <View className="flex-1 pb-6">
          <EmptyState
            icon={WarningCircleIcon}
            title={t('tickets.loadErrorTitle')}
            body={t('tickets.loadErrorBody')}
          />
          <View className="px-5" style={{ gap: 10 }}>
            <Button label={t('common.retry')} onPress={() => void products.refetch()} />
            <Button label={t('common.close')} variant="quiet" onPress={() => router.back()} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
