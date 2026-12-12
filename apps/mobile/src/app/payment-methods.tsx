import { useTranslation } from 'react-i18next';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PaymentMethods } from '@/features/payments/PaymentMethods';
import { ScreenHeader } from '@/features/places/ScreenHeader';

/** Screen 27, Payment methods. */
export default function PaymentMethodsScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-bg">
      <ScreenHeader title={t('payments.title')} />
      <ScrollView contentContainerClassName="px-4 pb-10 pt-2">
        <PaymentMethods />
      </ScrollView>
    </SafeAreaView>
  );
}
