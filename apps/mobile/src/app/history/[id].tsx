import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Receipt } from '@/features/history/Receipt';
import { ScreenHeader } from '@/features/places/ScreenHeader';

/** Screen 24b, Receipt: one purchase. */
export default function ReceiptScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <ScreenHeader title={t('history.receipt')} />
      <ScrollView contentContainerClassName="px-4 pb-10 pt-2">
        <Receipt orderId={id} />
      </ScrollView>
    </SafeAreaView>
  );
}
