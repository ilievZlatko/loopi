import type { PaymentMethodOption } from '@loopi/api-client';
import { CaretRightIcon, CreditCardIcon, LockSimpleIcon, PlusIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';

import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { usePaymentMethods, useSetDefaultMethod } from '@/features/history/queries';

/** "Visa •••• 4242". */
export function cardTitle(method: PaymentMethodOption): string {
  const brand = method.brand.charAt(0).toUpperCase() + method.brand.slice(1);
  return `${brand} •••• ${method.last4}`;
}

/**
 * Payment methods (screen 27). Until launch only the payment provider's test
 * cards exist: the rider picks which one checkout starts with, and can't add
 * a card of their own yet.
 */
export function PaymentMethods() {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  const methods = usePaymentMethods();
  const setDefault = useSetDefaultMethod();

  if (methods.isPending) return <ActivityIndicator className="mt-6" color={colors.textMuted} />;
  if (methods.isError) {
    const offline = methods.error instanceof ApiException && methods.error.code === 'offline';
    return (
      <View className="items-center rounded-card bg-surface p-5" style={[shadow, { gap: 12 }]}>
        <Text className="text-center text-[15px] text-text-muted">
          {t(offline ? 'errors.offline' : 'payments.loadError')}
        </Text>
        <Button variant="quiet" label={t('common.retry')} onPress={() => methods.refetch()} />
      </View>
    );
  }

  const options = (method: PaymentMethodOption) =>
    Alert.alert(cardTitle(method), undefined, [
      ...(method.default
        ? []
        : [{ text: t('payments.makeDefault'), onPress: () => setDefault.mutate(method.method) }]),
      { text: t('common.cancel'), style: 'cancel' as const },
    ]);

  return (
    <View style={{ gap: 16 }}>
      <View className="overflow-hidden rounded-card bg-surface" style={shadow}>
        {methods.data.map((method, i) => (
          <Pressable
            key={method.method}
            accessibilityRole="button"
            accessibilityLabel={[
              cardTitle(method),
              t('payments.expires', { date: method.expires }),
              method.default ? t('payments.default') : '',
            ]
              .filter(Boolean)
              .join(', ')}
            onPress={() => options(method)}
            className={`min-h-[64px] flex-row items-center px-4 py-3 active:opacity-70 ${
              i === 0 ? '' : 'border-t border-line'
            }`}
            style={{ gap: 12 }}
          >
            <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-field">
              <CreditCardIcon size={22} color={colors.text} />
            </View>
            <View className="flex-1">
              <Text weight="semibold" className="text-[15px]">
                {cardTitle(method)}
              </Text>
              <Text className="text-[13px] text-text-muted">
                {t(`payments.hint.${method.method}`, {
                  defaultValue: t('payments.expires', { date: method.expires }),
                  date: method.expires,
                })}
              </Text>
            </View>
            {setDefault.isPending && setDefault.variables === method.method ? (
              <ActivityIndicator color={colors.textMuted} />
            ) : method.default ? (
              <View className="rounded-full bg-primary px-2.5 py-1">
                <Text weight="bold" className="text-[12px] text-ink">
                  {t('payments.default')}
                </Text>
              </View>
            ) : null}
            <CaretRightIcon size={16} color={colors.textMuted} />
          </Pressable>
        ))}
      </View>
      {setDefault.isError ? (
        <Text accessibilityLiveRegion="polite" className="px-1 text-[13px] text-danger">
          {t(
            setDefault.error instanceof ApiException && setDefault.error.code === 'offline'
              ? 'errors.offline'
              : 'payments.saveError',
          )}
        </Text>
      ) : null}

      <View
        accessibilityState={{ disabled: true }}
        className="min-h-[56px] flex-row items-center justify-center rounded-card border-2 border-dashed border-line opacity-60"
        style={{ gap: 8 }}
      >
        <PlusIcon size={18} weight="bold" color={colors.text} />
        <Text weight="bold" className="text-[15px]">
          {t('payments.addCard')}
        </Text>
      </View>
      <Text className="px-1 text-[13px] leading-[18px] text-text-muted">
        {t('payments.testOnly')}
      </Text>
      <View className="flex-row px-1" style={{ gap: 8 }}>
        <LockSimpleIcon size={16} color={colors.textMuted} />
        <Text className="flex-1 text-[13px] leading-[18px] text-text-muted">
          {t('payments.lockNote')}
        </Text>
      </View>
    </View>
  );
}
