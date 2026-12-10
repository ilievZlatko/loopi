import type { Product } from '@loopi/api-client';
import { UsersIcon, WarningCircleIcon, WifiSlashIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { BusLogo } from '@/design/components/BusLogo';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { ProductGlyph, useProductText } from './ProductIcon';
import { useProducts } from './queries';
import { TicketShape } from './TicketShape';
import { formatPrice, MAX_RIDERS } from './tickets';

/** The ticket shop (screen 16): the six tickets in one column. */
export function Shop({ onChoose }: { onChoose: (product: Product) => void }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const products = useProducts();

  if (products.isPending) {
    return (
      <View style={{ gap: 10 }} accessibilityLabel={t('tickets.loading')}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} className="h-[104px] rounded-card bg-surface opacity-60" />
        ))}
      </View>
    );
  }

  if (products.isError) {
    const offline = products.error instanceof ApiException && products.error.code === 'offline';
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
        <Button label={t('common.retry')} variant="quiet" onPress={() => void products.refetch()} />
      </View>
    );
  }

  return (
    <View style={{ gap: 16 }}>
      {products.data.map((p) => (
        <ProductRow key={p.code} product={p} onPress={() => onChoose(p)} />
      ))}
      <Text className="mt-2 px-1 text-center text-[12px] text-text-muted">
        {t('tickets.pricesNote')}
      </Text>
    </View>
  );
}

function ProductRow({ product, onPress }: { product: Product; onPress: () => void }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { name, suits } = useProductText()(product.code);
  const price = formatPrice(product.price_cents, i18n.language);
  const tag = product.group ? t('tickets.groupTag') : t('tickets.personalTag');
  const riders = product.group
    ? t('tickets.upToRiders', { count: MAX_RIDERS })
    : t('tickets.oneRider');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${price}. ${suits}. ${tag}, ${riders}`}
      onPress={onPress}
      className="active:opacity-80"
    >
      <TicketShape
        stubSide="side"
        stub={
          <>
            <Text weight="black" className="text-[19px]">
              {price}
            </Text>
            <Text weight="semibold" className="text-[11px] text-text-muted">
              {product.group ? t('tickets.perRider') : t('tickets.perPass')}
            </Text>
          </>
        }
      >
        <View className="flex-row items-center" style={{ gap: 14 }}>
          <BusLogo size={48} color={colors.primaryText} />
          <View className="flex-1">
            <View className="flex-row items-center" style={{ gap: 6 }}>
              <ProductGlyph code={product.code} />
              <Text weight="extrabold" className="text-[17px]">
                {name}
              </Text>
            </View>
            <Text weight="semibold" numberOfLines={2} className="text-[13px] text-text-muted">
              {suits}
            </Text>
            <View className="mt-2 flex-row items-center" style={{ gap: 6 }}>
              <View className="rounded-full bg-field px-2 py-0.5">
                <Text weight="bold" className="text-[11px] text-text-muted">
                  {tag}
                </Text>
              </View>
              <UsersIcon size={13} color={colors.textMuted} />
              <Text weight="semibold" className="text-[12px] text-text-muted">
                {riders}
              </Text>
            </View>
          </View>
        </View>
      </TicketShape>
    </Pressable>
  );
}
