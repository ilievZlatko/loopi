import Constants from 'expo-constants';
import { router } from 'expo-router';
import { CaretRightIcon, MapTrifoldIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { useTabBottomSpace } from '@/features/wallet/pill';

/**
 * Screen 28, Settings: app settings, apart from the account (Profile tab).
 * Help and about for now; preferences come with their features.
 */
export default function SettingsScreen() {
  const bottomSpace = useTabBottomSpace();
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScrollView
        contentContainerClassName="px-4 pt-4"
        contentContainerStyle={{ paddingBottom: bottomSpace }}
      >
        <Text weight="black" accessibilityRole="header" className="mb-4 text-[28px]">
          {t('tabs.settings')}
        </Text>
        <Text weight="extrabold" className="mb-2 ml-1 text-[13px] uppercase text-text-muted">
          {t('settings.help')}
        </Text>
        <View className="rounded-card bg-surface" style={shadow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/data-sources')}
            className="min-h-[56px] flex-row items-center px-4 active:opacity-70"
            style={{ gap: 12 }}
          >
            <MapTrifoldIcon size={22} color={colors.text} />
            <Text weight="bold" className="flex-1 text-[15px]">
              {t('settings.dataSources')}
            </Text>
            <CaretRightIcon size={16} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text className="mt-6 text-center text-xs text-text-muted">
          {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
