import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';

import { TAB_BAR_HEIGHT, tabBarGap } from '@/features/shell/TabBar';

import { useActiveCredentials } from './useWallet';

/** The pill's height, so floating map buttons can move up above it. */
export const PILL_HEIGHT = 64;

const useHidden = create<{ hidden: boolean }>(() => ({ hidden: false }));

/**
 * Hides the active ticket pill while the calling screen is in front and
 * `hide` holds: screens with a bottom sheet (route options and details).
 */
export function useHidePill(hide: boolean) {
  useFocusEffect(
    useCallback(() => {
      if (!hide) return;
      useHidden.setState({ hidden: true });
      return () => useHidden.setState({ hidden: false });
    }, [hide]),
  );
}

/** Whether the active ticket pill shows above the tab bar now. */
export function usePillShown(): boolean {
  const hidden = useHidden((s) => s.hidden);
  return useActiveCredentials().length > 0 && !hidden;
}

/**
 * Room to leave under a tab's scrolling content, so its end clears the
 * floating tab bar and, when it shows, the ticket pill.
 */
export function useTabBottomSpace(): number {
  const insets = useSafeAreaInsets();
  const pill = usePillShown();
  return tabBarGap(insets.bottom) + TAB_BAR_HEIGHT + 24 + (pill ? PILL_HEIGHT + 8 : 0);
}
