import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { TabBar } from '@/features/shell/TabBar';
import { ActiveTicketPill } from '@/features/wallet/ActiveTicketPill';
import { useCredentialSync } from '@/features/wallet/useWallet';

/**
 * The five tabs: Plan · Schedule · Tickets · Settings · Profile (scope,
 * section 4), with the running ticket's pill floating above the tab bar.
 */
export default function TabsLayout() {
  useCredentialSync();
  return (
    <View className="flex-1">
      <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="schedule" />
        <Tabs.Screen name="tickets" />
        <Tabs.Screen name="settings" />
        <Tabs.Screen name="profile" />
      </Tabs>
      <ActiveTicketPill />
    </View>
  );
}
