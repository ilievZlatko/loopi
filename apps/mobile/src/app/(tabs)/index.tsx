import { MagnifyingGlass, MapTrifold } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/design/components/EmptyState';
import { Text } from '@/design/components/Text';
import { useTheme } from '@/design/theme';
import { AccountButton } from '@/features/shell/AccountButton';

/** Screen 6, the Plan home. The map and journey planning come in phases 1 and 4. */
export default function PlanScreen() {
  const { t } = useTranslation();
  const { colors, glass, shadow } = useTheme();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <View className="flex-row items-center px-4 pt-2" style={{ gap: 12 }}>
        <View
          className="h-14 flex-1 flex-row items-center rounded-card px-4"
          style={[
            { backgroundColor: glass.fill, borderColor: colors.line, borderWidth: 1 },
            shadow,
          ]}
          accessibilityRole="search"
        >
          <MagnifyingGlass size={20} color={colors.textMuted} />
          <Text weight="bold" className="ml-3 text-base text-text-muted">
            {t('plan.whereTo')}
          </Text>
        </View>
        <AccountButton />
      </View>
      <EmptyState icon={MapTrifold} title={t('plan.comingTitle')} body={t('plan.comingBody')} />
    </SafeAreaView>
  );
}
