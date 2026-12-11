import { Stack } from 'expo-router';

import { usePanes } from '@/features/shell/panes';
import { PanelLayout, panelOptions } from '@/features/shell/PanelLayout';

/**
 * The Schedule tab's own stack: line picker, line schedule, stop timetable.
 * The tab bar stays. On the open Duo a line or stop opens in the right panel,
 * beside the list.
 */
export default function ScheduleLayout() {
  const { split } = usePanes();
  const detail = panelOptions(split, {});
  return (
    <Stack
      screenOptions={{ headerShown: false }}
      screenLayout={({ route, children }) =>
        route.name === 'index' ? children : <PanelLayout>{children}</PanelLayout>
      }
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="line/[id]" options={detail} />
      <Stack.Screen name="stop/[id]" options={detail} />
    </Stack>
  );
}
