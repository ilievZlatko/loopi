import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { EditProfile } from '@/features/profile/EditProfile';

/** Edit profile, opened from the Profile tab. */
export default function ProfileEditScreen() {
  const { sheet } = useTheme();
  return (
    <SafeAreaView className="flex-1" edges={['bottom']} style={{ backgroundColor: sheet.fill }}>
      <EditProfile onClose={() => router.back()} />
    </SafeAreaView>
  );
}
