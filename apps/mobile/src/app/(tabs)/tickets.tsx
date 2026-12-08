import type { Product } from '@loopi/api-client';
import { router, useLocalSearchParams } from 'expo-router';
import { UserCircleIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { MyTickets } from '@/features/tickets/MyTickets';
import { Shop } from '@/features/tickets/Shop';
import { useTabBottomSpace } from '@/features/wallet/pill';

type TicketsView = 'buy' | 'mine';

/** The Tickets tab: the shop (screen 16) and My tickets (screen 20). */
export default function TicketsScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t } = useTranslation();
  const { view: param } = useLocalSearchParams<{ view?: string }>();
  const { status } = useSession();
  // Kept in the route, so "View tickets" after checkout can open My tickets.
  const view: TicketsView = param === 'mine' ? 'mine' : 'buy';
  const setView = (next: TicketsView) => router.setParams({ view: next });

  const choose = (product: Product) => {
    if (status !== 'signedIn') {
      session.showSignIn();
      return;
    }
    router.push({ pathname: '/checkout', params: { product: product.code } });
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.tickets')}
        </Text>
        <Switch value={view} onChange={setView} />
        <View className="mt-4">
          {view === 'buy' ? (
            <Shop onChoose={choose} />
          ) : status === 'signedIn' ? (
            <MyTickets onBuy={() => setView('buy')} />
          ) : (
            <GuestCard />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Switch({ value, onChange }: { value: TicketsView; onChange: (v: TicketsView) => void }) {
  const { t } = useTranslation();
  const options: { key: TicketsView; label: string }[] = [
    { key: 'buy', label: t('tickets.buy') },
    { key: 'mine', label: t('tickets.mine') },
  ];
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-full bg-surface p-1">
      {options.map((o) => {
        const selected = value === o.key;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.key)}
            className={`h-10 flex-1 items-center justify-center rounded-full ${selected ? 'bg-cta' : ''}`}
          >
            <Text
              weight={selected ? 'extrabold' : 'bold'}
              className={selected ? 'text-on-cta' : 'text-text-muted'}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function GuestCard() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View className="rounded-card bg-surface p-5">
      <View className="flex-row items-start">
        <UserCircleIcon size={40} weight="duotone" color={colors.primaryText} />
        <View className="ml-4 flex-1">
          <Text weight="extrabold" className="text-base">
            {t('tickets.guestTitle')}
          </Text>
          <Text className="mt-1 text-sm text-text-muted">{t('tickets.guestBody')}</Text>
        </View>
      </View>
      <View className="mt-5">
        <Button label={t('auth.signIn')} onPress={() => session.showSignIn()} />
      </View>
    </View>
  );
}
