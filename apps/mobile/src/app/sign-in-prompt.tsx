import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { parseSignInReason } from '@/features/auth/sign-in-prompt';
import { SignInPrompt } from '@/features/auth/SignInPrompt';

/** Asks a guest to sign in for buying or favourites (scope 6); a sheet sized to its content. */
export default function SignInPromptScreen() {
  const { bottom } = useSafeAreaInsets();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  // No flex-1: the form sheet takes this view's height.
  return (
    <View style={{ paddingBottom: bottom }}>
      <SignInPrompt reason={parseSignInReason(reason)} onClose={() => router.back()} />
    </View>
  );
}
