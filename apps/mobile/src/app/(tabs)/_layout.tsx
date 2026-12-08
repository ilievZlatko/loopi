import { Tabs } from 'expo-router';

import { TabBar } from '@/features/shell/TabBar';

/** The five tabs: Plan · Schedule · Tickets · Settings · Profile (scope, section 4). */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="schedule" />
      <Tabs.Screen name="tickets" />
      <Tabs.Screen name="settings" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
