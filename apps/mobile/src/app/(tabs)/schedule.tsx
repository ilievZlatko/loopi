import { Bus } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/design/components/EmptyState';

/** Screens 13–15, lines and stops. They come in phase 3. */
export default function ScheduleScreen() {
  const { t } = useTranslation();
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <EmptyState icon={Bus} title={t('schedule.emptyTitle')} body={t('schedule.emptyBody')} />
    </SafeAreaView>
  );
}
