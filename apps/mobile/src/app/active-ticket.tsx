import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePanes } from '@/features/shell/panes';
import { ActiveTicket } from '@/features/wallet/ActiveTicket';

/** The least room above the title, where the screen has no inset of its own (the open Duo). */
const MIN_TOP = 20;

/** Screen 21: the active ticket's QR code. */
export default function ActiveTicketScreen() {
  const insets = useSafeAreaInsets();
  const { split } = usePanes();
  return (
    <View
      className="flex-1 bg-bg"
      style={{
        paddingTop: Math.max(insets.top, MIN_TOP),
        // On the open Duo the ticket reaches as near the bottom as the side: it has
        // nothing to tap, so it may sit over the home indicator's strip.
        paddingBottom: split ? 0 : insets.bottom,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      {/* A full-screen modal sets its own status bar; keep it light on the black. */}
      <StatusBar style="auto" />
      <ActiveTicket onClose={() => router.back()} />
    </View>
  );
}
