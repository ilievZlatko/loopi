import { Stack } from 'expo-router';

/** The Schedule tab's own stack: line picker, line schedule, stop timetable. The tab bar stays. */
export default function ScheduleLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
