import { Platform } from 'react-native';

/**
 * Build settings from `EXPO_PUBLIC_*` variables (`.env` at the repository
 * root, passed on by `pnpm dev`). None of them are secret.
 */
export const config = {
  /** Our API. The Android emulator reaches this Mac at 10.0.2.2. */
  apiUrl:
    process.env.EXPO_PUBLIC_LOOPI_API_URL ||
    (Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://127.0.0.1:8080'),
  googleIosClientId: process.env.EXPO_PUBLIC_LOOPI_GOOGLE_IOS_CLIENT_ID || undefined,
  googleWebClientId: process.env.EXPO_PUBLIC_LOOPI_GOOGLE_WEB_CLIENT_ID || undefined,
};
