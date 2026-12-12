import { create } from 'zustand';

import { isLanguage, type Language } from './locale';

export type ClockFormat = '24h' | '12h';
export type ThemeChoice = 'system' | 'light' | 'dark';

/** The rider's app settings (screen 28), kept on the phone. */
export interface Preferences {
  /** Null follows the phone's language. */
  language: Language | null;
  clock: ClockFormat;
  theme: ThemeChoice;
  /** On: always calm motion. Off: follow the phone's setting. */
  reduceMotion: boolean;
  /** Bus due, get off next and arrived notifications during a trip. */
  tripAlerts: boolean;
  /** A warning before a ticket ends: 5 minutes ahead, a day ahead for week and month. */
  expiryAlerts: boolean;
}

export const defaultPreferences: Preferences = {
  language: null,
  clock: '24h',
  theme: 'system',
  reduceMotion: false,
  tripAlerts: true,
  expiryAlerts: true,
};

export const usePreferences = create<Preferences>(() => defaultPreferences);

/** Reads what was saved, ignoring anything it doesn't recognise. */
export function parsePreferences(raw: string | null): Preferences {
  let saved: Record<string, unknown> = {};
  try {
    const value: unknown = raw ? JSON.parse(raw) : {};
    if (value && typeof value === 'object') saved = value as Record<string, unknown>;
  } catch {
    // A broken value starts over from the defaults.
  }
  return {
    language: isLanguage(saved.language) ? saved.language : null,
    clock: saved.clock === '12h' ? '12h' : '24h',
    theme: saved.theme === 'light' || saved.theme === 'dark' ? saved.theme : 'system',
    reduceMotion: saved.reduceMotion === true,
    tripAlerts: saved.tripAlerts !== false,
    expiryAlerts: saved.expiryAlerts !== false,
  };
}

/** The clock format for plain functions that format times. */
export const clockFormat = (): ClockFormat => usePreferences.getState().clock;
