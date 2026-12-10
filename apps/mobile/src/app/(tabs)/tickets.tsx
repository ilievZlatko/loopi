import type { Product } from '@loopi/api-client';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { UserCircleIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { session, useSession } from '@/core/api/api';
import { Button } from '@/design/components/Button';
import { Segmented } from '@/design/components/Segmented';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { ticketsBackdrop } from '@/design/tokens';
import { MyTickets } from '@/features/tickets/MyTickets';
import { Shop } from '@/features/tickets/Shop';
import { useTabBottomSpace } from '@/features/wallet/pill';

type TicketsView = 'buy' | 'mine';

/** The Tickets tab: the shop (screen 16) and My tickets (screen 20). */
export default function TicketsScreen() {
  const bottomSpace = useTabBottomSpace();
  const scheme = useTheme().scheme === 'dark' ? 'dark' : 'light';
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
    <View className="flex-1">
      <LinearGradient
        colors={ticketsBackdrop[scheme]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView edges={['top']} className="flex-1">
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
    </View>
  );
}

function Switch({ value, onChange }: { value: TicketsView; onChange: (v: TicketsView) => void }) {
  const { t } = useTranslation();
  return (
    <Segmented
      options={[
        { key: 'buy', label: t('tickets.buy') },
        { key: 'mine', label: t('tickets.mine') },
      ]}
      value={value}
      onChange={onChange}
    />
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
