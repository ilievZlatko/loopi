import { router } from 'expo-router';
import { ArrowLeftIcon, ArrowSquareOutIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';

/** Who made the data Loopi shows, with the credit each one asks for. */
const SOURCES = [
  { key: 'osm', url: 'https://www.openstreetmap.org/copyright' },
  { key: 'tiles', url: 'https://openfreemap.org' },
  { key: 'search', url: 'https://photon.komoot.io' },
  { key: 'timetable', url: 'https://mobilitydatabase.org' },
  { key: 'routing', url: 'https://www.opentripplanner.org' },
  { key: 'maplibre', url: 'https://maplibre.org' },
] as const;

/** Screen 29, the "Map and data sources" part of Help and about. */
export default function DataSourcesScreen() {
  const { t } = useTranslation();
  const { colors, shadow } = useTheme();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <View className="flex-row items-center px-4 pb-2 pt-2" style={{ gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full bg-field"
        >
          <ArrowLeftIcon size={22} color={colors.text} />
        </Pressable>
        <Text weight="black" accessibilityRole="header" className="flex-1 text-xl">
          {t('sources.title')}
        </Text>
      </View>
      <ScrollView contentContainerClassName="px-4 pb-10 pt-2">
        <Text className="mb-4 px-1 text-[15px] leading-[21px] text-text-muted">
          {t('sources.intro')}
        </Text>
        <View className="rounded-card bg-surface" style={shadow}>
          {SOURCES.map((source, i) => (
            <Pressable
              key={source.key}
              accessibilityRole="link"
              accessibilityHint={t('sources.opensBrowser')}
              onPress={() => void Linking.openURL(source.url)}
              className={`flex-row items-center px-4 py-3.5 active:opacity-70 ${
                i > 0 ? 'border-t border-line' : ''
              }`}
              style={{ gap: 12 }}
            >
              <View className="flex-1">
                <Text weight="extrabold" className="text-[15px]">
                  {t(`sources.${source.key}.name`)}
                </Text>
                <Text className="mt-0.5 text-[13px] leading-[18px] text-text-muted">
                  {t(`sources.${source.key}.body`)}
                </Text>
              </View>
              <ArrowSquareOutIcon size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
        <Text className="mt-4 px-1 text-[13px] leading-[18px] text-text-muted">
          {t('sources.timesNote')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
