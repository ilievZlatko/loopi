import type { Journey, Ticket } from '@loopi/api-client';
import { router } from 'expo-router';
import { CheckCircleIcon, LightbulbIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Switch, View } from 'react-native';

import { session, useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useOrders } from '@/features/history/queries';
import { formatClock } from '@/features/plan/journeys';
import { useTrip } from '@/features/plan/trip-store';

import { type PassTip, passTip } from './pass-tip';
import { ProductIcon, useProductText } from './ProductIcon';
import { useMyTickets, useProducts } from './queries';
import { journeyWindow, recommend } from './recommend';
import { RidersStepper } from './RidersStepper';
import {
  coveringTickets,
  formatPrice,
  returnPlan,
  rideWindowMinutes,
  startsNow,
  type TicketPlan,
} from './tickets';

/**
 * The ticket card in route details (screen 10). With a held ticket that
 * lasts the ride it says "You're covered". Otherwise: the best ticket for
 * this journey with why it won (section 6.4), "Coming back today?" with
 * what it saves, the riders stepper, the total and Buy. Hidden for a walk, and while the prices can't be loaded.
 */
export function TicketCard({
  journey,
  toLabel,
  now,
}: {
  journey: Journey;
  /** What B is called, for the trip that starts once the ticket is bought. */
  toLabel: string;
  now: Date;
}) {
  const held = useMyTickets().data;
  const [buyMore, setBuyMore] = useState(false);
  const covering = coveringTickets(held ?? [], journey, now)[0];
  if (covering && !buyMore) {
    return (
      <CoveredCard
        ticket={covering}
        onStart={() =>
          useTrip.setState({
            travelling: { journey, toLabel },
            open: undefined,
            missed: undefined,
          })
        }
        onBuyMore={() => setBuyMore(true)}
      />
    );
  }
  return <BuyCard journey={journey} toLabel={toLabel} now={now} />;
}

function CoveredCard({
  ticket,
  onStart,
  onBuyMore,
}: {
  ticket: Ticket;
  onStart: () => void;
  onBuyMore: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { name } = useProductText()(ticket.product_code);
  return (
    <View className="mt-4 rounded-card border border-line bg-surface p-4" style={{ gap: 14 }}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
          <CheckCircleIcon size={24} weight="duotone" color={colors.primaryText} />
        </View>
        <View className="flex-1">
          <Text weight="extrabold" className="text-base">
            {t('plan.covered')}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {t('tickets.coveredBody', {
              name,
              time: formatClock(ticket.valid_until!, i18n.language),
            })}
          </Text>
        </View>
      </View>
      <Button label={t('trip.start')} variant="positive" onPress={onStart} />
      <Button
        label={t('tickets.showTicket')}
        variant="quiet"
        onPress={() => router.push('/active-ticket')}
      />
      <Pressable
        accessibilityRole="button"
        onPress={onBuyMore}
        hitSlop={8}
        className="items-center"
      >
        <Text weight="bold" className="text-[15px] text-primary-text">
          {t('tickets.buyForOthers')}
        </Text>
      </Pressable>
    </View>
  );
}

function BuyCard({ journey, toLabel, now }: { journey: Journey; toLabel: string; now: Date }) {
  const setBuyingFor = useTrip((s) => s.setBuyingFor);
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { status } = useSession();
  const text = useProductText();
  const products = useProducts();
  const orders = useOrders();
  const [riders, setRiders] = useState(1);
  const [comingBack, setComingBack] = useState(false);

  const window = rideWindowMinutes(journey);
  const travel = journeyWindow(journey);
  if (window === undefined || travel === undefined || !products.data) return null;
  const single = recommend(products.data, [travel], riders);
  const singleProduct = single?.tickets[0];
  const plan: TicketPlan | undefined = comingBack
    ? returnPlan(products.data, window, riders)
    : singleProduct && { product: singleProduct, perRider: 1 };
  if (!plan) return null;
  const { product, perRider, saving } = plan;

  const price = (cents: number) => formatPrice(cents, i18n.language);
  const { name } = text(product.code);
  const each = price(product.price_cents);
  const reason = comingBack
    ? perRider === 2
      ? t('tickets.eachWay', { price: each })
      : t('tickets.coversBoth', { price: each })
    : single?.reason.kind === 'tooShort'
      ? t('tickets.tooShort', { shorter: text(single.reason.shorter.code).name, price: each })
      : t('tickets.coversRide', { price: each });
  const savingLine =
    comingBack && saving
      ? t('tickets.savesOver', {
          saving: price(saving.cents),
          other:
            saving.over.perRider === 2
              ? t('tickets.twoOf', { name: text(saving.over.product.code).name })
              : text(saving.over.product.code).name,
        })
      : undefined;
  // Passes are personal: the tip is only for a rider buying for themself.
  const tip =
    riders === 1 && orders.data
      ? passTip(orders.data, products.data, now.getTime(), product.price_cents * perRider)
      : undefined;
  const buy = () => {
    if (status !== 'signedIn') {
      session.showSignIn();
      return;
    }
    setBuyingFor({ journey, toLabel });
    router.push({
      pathname: '/checkout',
      params: {
        product: product.code,
        riders: String(riders),
        trip: '1',
        ...(startsNow(journey, now.getTime()) ? { activate: '1' } : {}),
      },
    });
  };

  return (
    <View className="mt-4 rounded-card border border-line bg-surface p-4" style={{ gap: 14 }}>
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <ProductIcon code={product.code} size={40} />
        <View className="flex-1">
          <Text weight="extrabold" className="text-base">
            {perRider === 2 ? t('tickets.twoOf', { name }) : name}
          </Text>
          <Text weight="semibold" className="text-[13px] text-text-muted">
            {reason}
          </Text>
          {savingLine ? (
            <Text weight="bold" className="text-[13px] text-primary-text">
              {savingLine}
            </Text>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center justify-between">
        <Text weight="bold" className="flex-1 pr-3 text-[15px]">
          {t('tickets.comingBack')}
        </Text>
        <Switch
          accessibilityLabel={t('tickets.comingBack')}
          value={comingBack}
          onValueChange={setComingBack}
          trackColor={{ true: colors.primary }}
        />
      </View>
      {comingBack && perRider === 2 ? (
        <Text className="-mt-1 text-[13px] leading-[18px] text-text-muted">
          {t('tickets.returnLater', { price: price(product.price_cents * riders * 2) })}
        </Text>
      ) : null}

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

      {tip ? <PassTipNote tip={tip} /> : null}

      <Button
        label={
          status === 'signedIn'
            ? t('tickets.buyCount', { count: riders })
            : t('tickets.signInToBuy')
        }
        variant={status === 'signedIn' ? 'positive' : 'primary'}
        onPress={buy}
      />
    </View>
  );
}

/** The gentle pass tip (scope 6.4, rule 5): a quiet note with a way to the pass. */
function PassTipNote({ tip }: { tip: PassTip }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const span = tip.days >= 28 ? 'month' : 'week';
  const price = (cents: number) => formatPrice(cents, i18n.language);
  return (
    <View className="flex-row rounded-[16px] bg-field p-3" style={{ gap: 10 }}>
      <LightbulbIcon size={20} color={colors.textMuted} />
      <View className="flex-1" style={{ gap: 4 }}>
        <Text className="text-[13px] leading-[18px] text-text-muted">
          {t(`tickets.passTip.${span}`, {
            spent: price(tip.spentCents),
            price: price(tip.pass.price_cents),
          })}
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => router.push({ pathname: '/checkout', params: { product: tip.pass.code } })}
          className="self-start active:opacity-70"
        >
          <Text weight="semibold" className="text-[13px] text-primary-text">
            {t(`tickets.passTipAction.${span}`)}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
