import { Stack } from 'expo-router';

import { usePanes } from '@/features/shell/panes';
import { PanelLayout, panelOptions } from '@/features/shell/PanelLayout';

/**
 * The line picker is always the stack's first screen, also when a stop's
 * timetable opens from the map: on the open Duo the timetable is a panel
 * that needs the column under it, and Back lands on the list.
 */
export const unstable_settings = { anchor: 'index' };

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
