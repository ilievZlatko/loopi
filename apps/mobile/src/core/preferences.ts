import { Appearance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import i18n, { deviceLanguage } from './i18n';
import {
  defaultPreferences,
  parsePreferences,
  type Preferences,
  usePreferences,
} from './preferences-store';
import { secureStorage, type SecureStorage } from './session/storage';

const KEY = 'loopi.preferences';

function apply(next: Preferences, before?: Preferences): void {
  const language = next.language ?? deviceLanguage();
  if (language !== i18n.language || next.clock !== before?.clock) {
    // Changing the language (or announcing the same one again) re-renders
    // every screen that shows text, so times pick up a new clock format too.
    void i18n.changeLanguage(language);
  }
  if (next.theme !== before?.theme) {
    Appearance.setColorScheme(next.theme === 'system' ? 'auto' : next.theme);
  }
}

/** Loads the saved settings at start-up and applies them. */
export async function loadPreferences(storage: SecureStorage = secureStorage): Promise<void> {
  const next = parsePreferences(await storage.get(KEY).catch(() => null));
  apply(next, defaultPreferences);
  usePreferences.setState(next);
}

/** Changes one setting, applies it and saves it. */
export async function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
  storage: SecureStorage = secureStorage,
): Promise<void> {
  const before = usePreferences.getState();
  const next = { ...before, [key]: value };
  usePreferences.setState(next);
  apply(next, before);
  await storage.set(KEY, JSON.stringify(next)).catch(() => undefined);
}

/** Whether to keep motion calm: the rider's setting or the phone's. */
export function useReduceMotion(): boolean {
  const system = useReducedMotion();
  return usePreferences((p) => p.reduceMotion) || system;
}

export * from './preferences-store';
