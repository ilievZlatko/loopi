import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { ShareSheet } from '@/features/tickets/ShareSheet';

/** Screen 22: share ready tickets from a purchase with friends. */
export default function ShareScreen() {
  const { order } = useLocalSearchParams<{ order: string }>();
  const { sheet } = useTheme();
  return (
    <SafeAreaView className="flex-1" edges={['bottom']} style={{ backgroundColor: sheet.fill }}>
      <ShareSheet orderId={order} onClose={() => router.back()} />
    </SafeAreaView>
  );
}
