import { TicketIcon } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/design/components/EmptyState';

/** Screen 20, My tickets. Buying comes in phase 5. */
export default function TicketsScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <EmptyState icon={TicketIcon} title={t('tickets.emptyTitle')} body={t('tickets.emptyBody')} />
    </SafeAreaView>
  );
}
