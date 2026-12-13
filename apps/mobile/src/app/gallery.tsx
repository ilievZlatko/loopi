import { Redirect, router } from 'expo-router';

import { Gallery } from '@/features/dev/Gallery';

/** The component gallery: development builds only, opened from Settings. */
export default function GalleryScreen() {
  if (!__DEV__) return <Redirect href="/" />;
  return <Gallery onClose={() => router.back()} />;
}
