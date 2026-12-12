import { clockFormat, parsePreferences, usePreferences } from '../preferences-store';
import { formatClock } from '../../features/plan/journeys';
import { hourLabel } from '../../features/schedule/timetable';

describe('saved preferences', () => {
  it('reads what was saved and ignores the rest', () => {
    expect(
      parsePreferences(JSON.stringify({ language: 'uk', clock: '12h', theme: 'dark' })),
    ).toEqual({
      language: 'uk',
      clock: '12h',
      theme: 'dark',
      reduceMotion: false,
      tripAlerts: true,
      expiryAlerts: true,
    });
    expect(
      parsePreferences(
        JSON.stringify({
          language: 'fr',
          clock: 'x',
          reduceMotion: 'yes',
          tripAlerts: false,
          expiryAlerts: false,
        }),
      ),
    ).toEqual({
      language: null,
      clock: '24h',
      theme: 'system',
      reduceMotion: false,
      tripAlerts: false,
      expiryAlerts: false,
    });
    expect(parsePreferences('{broken')).toMatchObject({ clock: '24h' });
    expect(parsePreferences(null)).toMatchObject({ language: null });
  });
});

describe('time format', () => {
  // 14:05 in Varna (UTC+2 in winter).
  const afternoon = '2026-12-10T12:05:00Z';
  afterEach(() => usePreferences.setState({ clock: '24h' }));

  it('follows the rider’s setting', () => {
    expect(formatClock(afternoon, 'en')).toBe('14:05');
    usePreferences.setState({ clock: '12h' });
    expect(clockFormat()).toBe('12h');
    expect(formatClock(afternoon, 'en')).toMatch(/^2:05\s?pm$/i);
  });

  it('formats in every language', () => {
    expect(formatClock(afternoon, 'bg', '24h')).toBe('14:05');
    expect(formatClock(afternoon, 'uk', '24h')).toBe('14:05');
    expect(formatClock(afternoon, 'de', '24h')).toBe('14:05');
  });

  it('labels timetable hours in either format', () => {
    expect(hourLabel(14, 'en', '24h')).toEqual({ hour: '14' });
    expect(hourLabel(14, 'en', '12h')).toMatchObject({ hour: '2' });
    expect(hourLabel(14, 'en', '12h').period).toMatch(/pm/i);
    expect(hourLabel(0, 'en', '12h')).toMatchObject({ hour: '12' });
  });
});
