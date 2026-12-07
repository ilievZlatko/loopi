import type { Journey } from '@loopi/api-client';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { session, useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';

import { ProductIcon, useProductText } from './ProductIcon';
import { useProducts } from './queries';
import { RidersStepper } from './RidersStepper';
import { bestProduct, formatPrice, rideWindowMinutes } from './tickets';

/**
 * The ticket card in route details (screen 10): the best ticket for this
 * journey, the riders stepper, the total and Buy. Hidden for a walk, and
 * while the prices can't be loaded.
 */
export function TicketCard({ journey }: { journey: Journey }) {
  const { t, i18n } = useTranslation();
  const { status } = useSession();
  const text = useProductText();
  const products = useProducts();
  const [riders, setRiders] = useState(1);

  const window = rideWindowMinutes(journey);
  if (window === undefined || !products.data) return null;
  const product = bestProduct(products.data, window, riders);
  if (!product) return null;

  const price = (cents: number) => formatPrice(cents, i18n.language);
  const { name } = text(product.code);
  const buy = () => {
    if (status !== 'signedIn') {
      session.showSignIn();
      return;
    }
    router.push({
      pathname: '/checkout',
      params: { product: product.code, riders: String(riders) },
    });
  };

  return (
    <View className="mt-4 rounded-card border border-line bg-surface p-4" style={{ gap: 14 }}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <ProductIcon code={product.code} size={40} />
        <View className="flex-1">
          <Text weight="extrabold" className="text-base">
            {name}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('tickets.coversRide', { price: price(product.price_cents) })}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <View className="flex-1 pr-3">
          <Text weight="bold" className="text-[15px]">
            {t('tickets.riders')}
          </Text>
          {!product.group ? (
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {t('tickets.personal')}
            </Text>
          ) : null}
        </View>
        {product.group ? (
          <RidersStepper value={riders} onChange={setRiders} />
        ) : (
          <Text weight="black" className="text-base">
            1
          </Text>
        )}
      </View>

      <View className="flex-row items-baseline justify-between">
        <Text weight="semibold" className="text-[14px] text-text-muted">
          {riders > 1
            ? t('tickets.breakdown', { count: riders, price: price(product.price_cents) })
            : t('tickets.total')}
        </Text>
        <Text weight="black" className="text-xl">
          {price(product.price_cents * riders)}
        </Text>
      </View>

      <Button
        label={
          status === 'signedIn'
            ? t('tickets.buyCount', { count: riders })
            : t('tickets.signInToBuy')
        }
        onPress={buy}
      />
    </View>
  );
}
