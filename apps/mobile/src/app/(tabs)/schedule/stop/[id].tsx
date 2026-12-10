import { useLocalSearchParams } from 'expo-router';

import { StopTimetable } from '@/features/schedule/StopTimetable';

/** Screen 14b: a stop's whole day on one line and direction. */
export default function StopTimetableScreen() {
  const { id, line, direction, date } = useLocalSearchParams<{
    id: string;
    line: string;
    direction?: string;
    date?: string;
  }>();
  return <StopTimetable stopId={id} lineId={line} direction={Number(direction ?? 0)} date={date} />;
}
