import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { ClaimSheet } from '@/features/tickets/ClaimSheet';

/** Screen 23: claim a ticket a friend shared, by typing its code. */
export default function ClaimScreen() {
  const { sheet } = useTheme();
  return (
    <SafeAreaView className="flex-1" edges={['bottom']} style={{ backgroundColor: sheet.fill }}>
      <ClaimSheet
        onClose={() => router.back()}
        onClaimed={() => router.dismissTo({ pathname: '/tickets', params: { view: 'mine' } })}
      />
    </SafeAreaView>
  );
}
