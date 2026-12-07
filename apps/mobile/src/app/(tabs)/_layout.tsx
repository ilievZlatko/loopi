import { Tabs } from 'expo-router';

import { TabBar } from '@/features/shell/TabBar';

/** The four tabs: Plan · Tickets · Schedule · Settings (scope, section 4). */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tickets" />
      <Tabs.Screen name="schedule" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
