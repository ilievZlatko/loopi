import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { ClaimSheet } from '@/features/tickets/ClaimSheet';

/**
 * Screen 23 from a claim link or a scanned claim QR (`loopi://claim/K7M2QXR`):
 * straight to the preview.
 */
export default function ClaimLinkScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { sheet } = useTheme();
  // Opened from a link the app may have started with: nothing under it to go back to.
  const close = () => (router.canDismiss() ? router.dismiss() : router.replace('/tickets'));
  return (
    <SafeAreaView className="flex-1" edges={['bottom']} style={{ backgroundColor: sheet.fill }}>
      <ClaimSheet
        initialCode={code}
        onClose={close}
        onClaimed={() => router.dismissTo({ pathname: '/tickets', params: { view: 'mine' } })}
      />
    </SafeAreaView>
  );
}
