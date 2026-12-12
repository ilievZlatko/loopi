import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HistoryList } from '@/features/history/HistoryList';
import { ScreenHeader } from '@/features/places/ScreenHeader';

/** Screen 24, History: the rider's purchases by month. */
export default function HistoryScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <ScreenHeader title={t('history.title')} />
      <ScrollView contentContainerClassName="px-4 pb-10 pt-2">
        <HistoryList />
      </ScrollView>
    </SafeAreaView>
  );
}
