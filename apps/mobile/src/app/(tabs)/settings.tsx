import Constants from 'expo-constants';
import { router } from 'expo-router';
import {
  BellIcon,
  ClockIcon,
  GlobeIcon,
  MapPinIcon,
  MapTrifoldIcon,
  PaletteIcon,
  MoonIcon,
  SparkleIcon,
  TimerIcon,
} from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { deviceLanguage } from '@/core/i18n';
import { type Language, languageNames, languages } from '@/core/locale';
import { setPreference, usePreferences } from '@/core/preferences';
import { Text } from '@/design/components/Text';
import { formatClock } from '@/features/plan/journeys';
import { syncLanguage } from '@/features/profile/account';
import { ChoiceRow, LinkRow, RowGroup, ToggleRow } from '@/features/settings/rows';
import { useTabBottomSpace } from '@/features/wallet/pill';

/** An afternoon time, to show what each clock format looks like. */
const SAMPLE = '2026-06-01T11:30:00Z';

/**
 * Screen 28, Settings: app settings, open to guests too. The account is the
 * Profile tab. Everything here is kept on the phone.
 */
export default function SettingsScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t, i18n } = useTranslation();
  const preferences = usePreferences();
  const language = preferences.language ?? deviceLanguage();

  const changeLanguage = (next: Language) => {
    void setPreference('language', next);
    void syncLanguage(next);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.settings')}
        </Text>

        <RowGroup title={t('settings.preferences')}>
          <ChoiceRow
            first
            icon={GlobeIcon}
            label={t('settings.language')}
            value={language}
            options={languages.map((l) => ({ value: l, label: languageNames[l] }))}
            onChange={changeLanguage}
          />
          <ChoiceRow
            icon={ClockIcon}
            label={t('settings.clock')}
            value={preferences.clock}
            options={[
              {
                value: '24h',
                label: t('settings.clock24'),
                hint: formatClock(SAMPLE, i18n.language, '24h'),
              },
              {
                value: '12h',
                label: t('settings.clock12'),
                hint: formatClock(SAMPLE, i18n.language, '12h'),
              },
            ]}
            onChange={(clock) => void setPreference('clock', clock)}
          />
          <ChoiceRow
            icon={MoonIcon}
            label={t('settings.theme')}
            value={preferences.theme}
            options={[
              { value: 'system', label: t('settings.themeSystem') },
              { value: 'light', label: t('settings.themeLight') },
              { value: 'dark', label: t('settings.themeDark') },
            ]}
            onChange={(theme) => void setPreference('theme', theme)}
          />
          <ToggleRow
            icon={SparkleIcon}
            label={t('settings.reduceMotion')}
            hint={t('settings.reduceMotionHint')}
            value={preferences.reduceMotion}
            onChange={(on) => void setPreference('reduceMotion', on)}
          />
          <ToggleRow
            icon={BellIcon}
            label={t('settings.tripAlerts')}
            hint={t('settings.tripAlertsHint')}
            value={preferences.tripAlerts}
            onChange={(on) => void setPreference('tripAlerts', on)}
          />
          <ToggleRow
            icon={TimerIcon}
            label={t('settings.expiryAlerts')}
            hint={t('settings.expiryAlertsHint')}
            value={preferences.expiryAlerts}
            onChange={(on) => void setPreference('expiryAlerts', on)}
          />
          <LinkRow
            icon={MapPinIcon}
            label={t('settings.location')}
            hint={t('settings.locationHint')}
            onPress={() => void Linking.openSettings()}
          />
        </RowGroup>

        <RowGroup title={t('settings.help')}>
          <LinkRow
            first
            icon={MapTrifoldIcon}
            label={t('settings.dataSources')}
            onPress={() => router.push('/data-sources')}
          />
        </RowGroup>

        {__DEV__ ? (
          // Development builds only; riders never see it, so it isn't translated.
          <RowGroup title="Developer">
            <LinkRow
              first
              icon={PaletteIcon}
              label="Component gallery"
              onPress={() => router.push('/gallery')}
            />
          </RowGroup>
        ) : null}

        <Text className="text-center text-xs text-text-muted">
          {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
