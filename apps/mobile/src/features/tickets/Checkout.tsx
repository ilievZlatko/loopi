import type { CreatedOrder, PaymentMethod, Product } from '@loopi/api-client';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeftIcon,
  CheckIcon,
  CreditCardIcon,
  HourglassMediumIcon,
  type Icon,
  InfoIcon,
  XIcon,
} from 'phosphor-react-native';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

import { useReduceMotion } from '@/core/preferences';
import { IconButton } from '@/design/components/IconButton';
import { ApiException } from '@/core/api/errors';
import { Button } from '@/design/components/Button';
import { ErrorText } from '@/design/components/ErrorText';
import { Segmented } from '@/design/components/Segmented';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

import { formatClock } from '@/features/plan/journeys';
import { usePaymentMethods } from '@/features/history/queries';

import { ProductIcon, useProductText } from './ProductIcon';
import { SuccessBurst } from './SuccessBurst';
import { useBuy } from './queries';
import { RidersStepper } from './RidersStepper';
import { clampRiders, formatPrice } from './tickets';

type Step = 'options' | 'pay' | 'done';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** Test cards of the fake payment provider: one pays, one is declined. */
const METHODS: { method: PaymentMethod; label: string }[] = [
  { method: 'test_card', label: 'tickets.testCard' },
  { method: 'test_card_declined', label: 'tickets.testCardDeclined' },
];

/**
 * Riders and options (17), checkout (18) and success (19) as steps of one
 * screen. Each purchase gets an idempotency key that is kept for retries and
 * replaced only once the API has said no.
 */
export function Checkout({
  product,
  initialRiders,
  onClose,
  onViewTickets,
  activateNow: startNow = false,
  ownRideUntil = null,
  onBought,
}: {
  product: Product;
  initialRiders: number;
  onClose: () => void;
  onViewTickets: () => void;
  /** Start the ticket at once by default: bought for a ride that leaves within minutes. */
  activateNow?: boolean;
  /** When the rider's own ticket ends, if one runs: until then a new one can't start (scope 6.1). */
  ownRideUntil?: string | null;
  onBought?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const text = useProductText()(product.code);
  const calm = useReduceMotion();
  const price = (cents: number) => formatPrice(cents, i18n.language);

  const [step, setStep] = useState<Step>('options');
  const [riders, setRiders] = useState(() => clampRiders(initialRiders, product));
  const [chosenNow, setActivateNow] = useState(startNow);
  // While the rider's own ticket runs, a new one waits as ready: the API would keep it so anyway.
  const activateNow = chosenNow && !ownRideUntil;
  // The rider's default from Payment methods, until they pick another here.
  const defaultMethod = usePaymentMethods().data?.find((m) => m.default)?.method;
  const [pickedMethod, setMethod] = useState<PaymentMethod>();
  const method: PaymentMethod = pickedMethod ?? defaultMethod ?? 'test_card';
  const [order, setOrder] = useState<CreatedOrder>();
  const key = useRef<string | undefined>(undefined);
  const buy = useBuy();
  const total = product.price_cents * riders;

  const pay = () => {
    key.current ??= randomUUID();
    buy.mutate(
      {
        order: {
          product_code: product.code,
          riders,
          activate_now: activateNow,
          payment_method: method,
        },
        key: key.current,
      },
      {
        onSuccess: (created) => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setOrder(created);
          setStep('done');
          onBought?.();
        },
        onError: (error) => {
          // The API answered: this key is spent. A lost connection keeps it, so
          // a retry of the same purchase can't pay twice.
          const code = error instanceof ApiException ? error.code : 'unknown';
          if (code !== 'offline' && code !== 'server' && code !== 'order_in_progress') {
            key.current = undefined;
          }
        },
      },
    );
  };

  // Anything changed after a failed try is a new purchase.
  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      key.current = undefined;
      buy.reset();
      set(v);
    };

  const header = (title: string, back?: () => void) => (
    <View className="mb-5 flex-row items-center" style={{ gap: 12 }}>
      {back ? <RoundButton icon={ArrowLeftIcon} label={t('common.back')} onPress={back} /> : null}
      <Text weight="black" accessibilityRole="header" className="flex-1 text-[22px]">
        {title}
      </Text>
      <RoundButton icon={XIcon} label={t('common.close')} onPress={onClose} />
    </View>
  );

  if (step === 'done' && order) {
    const ready = order.tickets.filter((x) => x.status === 'ready').length;
    return (
      <ScrollView contentContainerClassName="px-5 pb-10 pt-4">
        <View className="flex-row justify-end">
          <RoundButton icon={XIcon} label={t('common.close')} onPress={onClose} />
        </View>
        <View className="items-center">
          <SuccessBurst />
          {/* Room for the confetti round the badge. */}
          <Text weight="black" accessibilityRole="header" className="mt-10 text-center text-2xl">
            {t('tickets.successTitle')}
          </Text>
          <Text className="mt-2 text-center text-[15px] leading-[21px] text-text-muted">
            {ready === order.tickets.length ? t('tickets.successBody') : t('tickets.successActive')}
          </Text>
        </View>
        <Animated.View
          entering={
            calm ? FadeIn.duration(200) : FadeInDown.delay(260).duration(320).easing(EASE_OUT)
          }
          className="mt-6 flex-row items-center rounded-card bg-surface p-4"
          style={{ gap: 12 }}
        >
          <ProductIcon code={product.code} />
          <View className="flex-1">
            <Text weight="extrabold" className="text-base">
              {text.name}
            </Text>
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {ready === order.tickets.length
                ? t('tickets.readyNotActive')
                : t('tickets.activeNow')}
            </Text>
          </View>
          <View className="rounded-full bg-field px-3 py-1">
            <Text weight="black" className="text-sm">
              × {order.tickets.length}
            </Text>
          </View>
        </Animated.View>
        <Text weight="semibold" className="mt-3 text-center text-[13px] text-text-muted">
          {t('tickets.paidWith', { price: price(order.total_cents), method: order.payment_label })}
        </Text>
        <View className="mt-6" style={{ gap: 10 }}>
          <Button label={t('tickets.viewTickets')} onPress={onViewTickets} />
          <Button label={t('tickets.done')} variant="quiet" onPress={onClose} />
        </View>
      </ScrollView>
    );
  }

  if (step === 'pay') {
    const failure = buy.error instanceof ApiException ? buy.error.code : buy.error ? 'unknown' : '';
    return (
      <ScrollView contentContainerClassName="px-5 pb-10 pt-4" keyboardShouldPersistTaps="handled">
        {header(t('tickets.payTitle'), buy.isPending ? undefined : () => setStep('options'))}
        <View className="mb-4 self-start rounded-full bg-primary-soft px-3 py-1">
          <Text weight="extrabold" className="text-[12px] text-primary-text">
            {t('tickets.testPayment')}
          </Text>
        </View>

        <View className="rounded-card bg-surface p-4" style={{ gap: 10 }}>
          <Row
            label={t('tickets.orderLine', { name: text.name, count: riders })}
            value={price(total)}
          />
          <Row
            label={t('tickets.starts')}
            value={activateNow ? t('tickets.startsNow') : t('tickets.startsLater')}
          />
          <View className="h-px bg-line" />
          <Row label={t('tickets.total')} value={price(total)} strong />
        </View>

        <Text weight="extrabold" className="mb-2 ml-1 mt-6 text-[13px] uppercase text-text-muted">
          {t('tickets.payWith')}
        </Text>
        <View className="rounded-card bg-surface" accessibilityRole="radiogroup">
          {METHODS.map((m, i) => (
            <Choice
              key={m.method}
              icon={CreditCardIcon}
              label={t(m.label)}
              selected={method === m.method}
              divider={i > 0}
              onPress={() => change(setMethod)(m.method)}
            />
          ))}
        </View>

        <ErrorText
          message={
            failure
              ? t(`tickets.error.${failure}`, { defaultValue: t('tickets.error.unknown') })
              : null
          }
        />

        <View className="mt-6">
          <Button
            label={t('tickets.payAmount', { price: price(total) })}
            variant="positive"
            loading={buy.isPending}
            onPress={pay}
          />
        </View>
        <Text className="mt-3 text-center text-[12px] text-text-muted">
          {t('tickets.testNote')}
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerClassName="px-5 pb-10 pt-4">
      {header(t('tickets.optionsTitle'))}
      <View className="flex-row items-center rounded-card bg-surface p-4" style={{ gap: 12 }}>
        <ProductIcon code={product.code} />
        <View className="flex-1">
          <Text weight="extrabold" className="text-base">
            {text.name}
          </Text>
          {text.suits ? (
            <Text weight="semibold" className="text-[13px] text-text-muted">
              {text.suits}
            </Text>
          ) : null}
        </View>
        <Text weight="black" className="text-base">
          {price(product.price_cents)}
        </Text>
      </View>

      <View className="mt-4 rounded-card bg-surface p-4">
        <View className="flex-row items-center justify-between">
          <Text weight="extrabold" className="text-base">
            {t('tickets.riders')}
          </Text>
          {product.group ? (
            <RidersStepper value={riders} onChange={change(setRiders)} />
          ) : (
            <View className="rounded-full bg-field px-3 py-1">
              <Text weight="bold" className="text-[13px]">
                {t('tickets.personal')}
              </Text>
            </View>
          )}
        </View>
        <Text className="mt-2 text-[13px] text-text-muted">
          {product.group ? t('tickets.groupHint') : t('tickets.personalHint')}
        </Text>
      </View>

      <Text weight="extrabold" className="mb-2 ml-1 mt-6 text-[13px] uppercase text-text-muted">
        {t('tickets.whenStarts')}
      </Text>
      {ownRideUntil ? (
        <View className="flex-row rounded-card bg-surface p-4" style={{ gap: 10 }}>
          <HourglassMediumIcon size={20} color={colors.text} />
          <View className="flex-1">
            <Text weight="extrabold" className="text-[15px]">
              {t('tickets.keepForLater')}
            </Text>
            <Text className="mt-1 text-[13px] leading-[18px] text-text-muted">
              {t('tickets.checkoutWaits', {
                time: formatClock(ownRideUntil, i18n.language),
              })}
            </Text>
          </View>
        </View>
      ) : (
        <>
          <Segmented
            role="radio"
            onSurface
            options={[
              { key: 'now', label: t('tickets.activateNow') },
              { key: 'later', label: t('tickets.keepForLater') },
            ]}
            value={activateNow ? 'now' : 'later'}
            onChange={(v) => change(setActivateNow)(v === 'now')}
          />
          <View className="mt-2 flex-row items-center px-1" style={{ gap: 6 }}>
            <InfoIcon size={14} color={colors.textMuted} />
            <Text className="flex-1 text-[13px] text-text-muted">
              {t(activateNow ? 'tickets.activateNowHint' : 'tickets.keepForLaterHint')}
            </Text>
          </View>
        </>
      )}

      <View className="mt-6 flex-row items-baseline justify-between px-1">
        <Text weight="semibold" className="text-[14px] text-text-muted">
          {t('tickets.breakdown', { count: riders, price: price(product.price_cents) })}
        </Text>
        <Text weight="black" className="text-2xl">
          {price(total)}
        </Text>
      </View>
      <View className="mt-4">
        <Button label={t('tickets.continueToPay')} onPress={() => setStep('pay')} />
      </View>
    </ScrollView>
  );
}

function RoundButton({
  icon: Glyph,
  label,
  onPress,
}: {
  icon: Icon;
  label: string;
  onPress: () => void;
}) {
  return <IconButton icon={Glyph} label={label} onPress={onPress} />;
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View className="flex-row items-center justify-between" style={{ gap: 12 }}>
      <Text
        weight={strong ? 'extrabold' : 'semibold'}
        className={`flex-1 text-[15px] ${strong ? '' : 'text-text-muted'}`}
      >
        {label}
      </Text>
      <Text weight={strong ? 'black' : 'bold'} className={strong ? 'text-lg' : 'text-[15px]'}>
        {value}
      </Text>
    </View>
  );
}

/** A radio row with an icon, a label and an optional hint. */
function Choice({
  icon: Glyph,
  label,
  hint,
  selected,
  divider,
  onPress,
}: {
  icon: Icon;
  label: string;
  hint?: string;
  selected: boolean;
  divider?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={hint ? `${label}. ${hint}` : label}
      onPress={onPress}
      className={`flex-row items-center px-4 py-3.5 ${divider ? 'border-t border-line' : ''}`}
      style={{ gap: 12 }}
    >
      <Glyph size={22} color={selected ? colors.primaryText : colors.textMuted} />
      <View className="flex-1">
        <Text weight="bold" className="text-[15px]">
          {label}
        </Text>
        {hint ? <Text className="text-[13px] text-text-muted">{hint}</Text> : null}
      </View>
      <View
        className={`h-6 w-6 items-center justify-center rounded-full ${selected ? 'bg-primary' : 'border-2 border-line'}`}
      >
        {selected ? <CheckIcon size={14} weight="bold" color={colors.ink} /> : null}
      </View>
    </Pressable>
  );
}
