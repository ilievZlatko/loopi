import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { useTheme } from '@/design/theme';
import { usePanes } from '@/features/shell/panes';
import { TabBar } from '@/features/shell/TabBar';
import { TripBar } from '@/features/trip/TripBar';
import { useTripTracking } from '@/features/trip/useTrip';
import { ActiveTicketPill } from '@/features/wallet/ActiveTicketPill';
import { useCredentialSync } from '@/features/wallet/useWallet';
import { useExpiryNotifications } from '@/features/tickets/expiry-notifications';

/** The tab screens' own padding at the sides. */
const SCREEN_PADDING = 16;

/**
 * The five tabs: Plan · Schedule · Tickets · Settings · Profile (scope,
 * section 4), with the running ticket's pill floating above the tab bar and,
 * during a trip, the trip bar above that.
 */
export default function TabsLayout() {
  useCredentialSync();
  useExpiryNotifications();
  useTripTracking();
  const panes = usePanes();
  const { colors } = useTheme();
  // On the open Duo the tabs other than Plan keep to the left column; Plan
  // lays out its own map pane.
  // The screens keep their own 16 a side, so their content lines up with the column.
  const columnScene = panes.rail
    ? {
        backgroundColor: colors.bg,
        paddingLeft: panes.column.left - SCREEN_PADDING,
        paddingRight: panes.width - panes.column.left - panes.column.width - SCREEN_PADDING,
      }
    : undefined;
  return (
    <View className="flex-1">
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          sceneStyle: route.name === 'index' ? undefined : columnScene,
        })}
        tabBar={(props) => <TabBar {...props} />}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="schedule" />
        <Tabs.Screen name="tickets" />
        <Tabs.Screen name="settings" />
        <Tabs.Screen name="profile" />
      </Tabs>
      <TripBar />
      <ActiveTicketPill />
    </View>
  );
}
