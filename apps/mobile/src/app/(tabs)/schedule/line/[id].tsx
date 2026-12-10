import { useLocalSearchParams } from 'expo-router';

import { LineSchedule } from '@/features/schedule/LineSchedule';

/** Screen 14: a line's schedule. */
export default function LineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LineSchedule id={id} />;
}
