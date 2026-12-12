import { unstable_settings } from '@/app/(tabs)/schedule/_layout';

describe('Schedule stack', () => {
  // A stop's timetable opened from the map needs the line picker under it:
  // without it the open Duo showed a blank Schedule tab.
  it('always starts with the line picker', () => {
    expect(unstable_settings.anchor).toBe('index');
  });
});
