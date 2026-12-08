import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActiveTicket } from '@/features/wallet/ActiveTicket';

/** Screen 21: the active ticket's QR code. */
export default function ActiveTicketScreen() {
  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
      {/* A full-screen modal sets its own status bar; keep it light on the black. */}
      <StatusBar style="light" />
      <ActiveTicket onClose={() => router.back()} />
    </SafeAreaView>
  );
}
