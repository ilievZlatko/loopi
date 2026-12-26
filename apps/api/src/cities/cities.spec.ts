import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { GRAPH_DAYS_BACK } from '../journeys/otp-planner';
import { CITIES, cityAt, cityOfId, nearestCity } from './cities';

const root = join(__dirname, '../../../..');

describe('cities', () => {
  it('finds the city a point is in, and none in between', () => {
    expect(cityAt({ lat: 42.6853, lon: 23.319 })?.id).toBe('sofia');
    expect(cityAt({ lat: 42.1345, lon: 24.741 })?.id).toBe('plovdiv');
    expect(cityAt({ lat: 43.2045, lon: 27.91 })?.id).toBe('varna');
    expect(cityAt({ lat: 42.4972, lon: 27.4703 })?.id).toBe('burgas');
    expect(cityAt({ lat: 42.7, lon: 25.5 })).toBeUndefined();
  });

  it('keeps each centre inside its own area, and no two areas overlap', () => {
    for (const c of CITIES) {
      expect(cityAt(c.center)).toBe(c);
      const corners = [
        { lat: c.area.minLat, lon: c.area.minLon },
        { lat: c.area.minLat, lon: c.area.maxLon },
        { lat: c.area.maxLat, lon: c.area.minLon },
        { lat: c.area.maxLat, lon: c.area.maxLon },
      ];
      for (const corner of corners) expect(cityAt(corner)).toBe(c);
    }
  });

  it('finds the nearest city for a point outside all of them', () => {
    expect(nearestCity({ lat: 43.23, lon: 27.95 }).id).toBe('varna');
    expect(nearestCity({ lat: 42.7, lon: 27.7 }).id).toBe('burgas');
    expect(nearestCity({ lat: 42.2, lon: 24.33 }).id).toBe('plovdiv');
  });

  it('reads the city from an id', () => {
    expect(cityOfId('varna:TASRUD_2')?.id).toBe('varna');
    for (const id of ['1:1000', 'varna', 'varna:', ':1000', 'nope']) {
      expect(cityOfId(id)).toBeUndefined();
    }
  });

  it('has the same cities as the routing graph and the data scripts', () => {
    const ids = CITIES.map((c) => c.id);
    const build = JSON.parse(readFileSync(join(root, 'deploy/otp/build-config.json'), 'utf8')) as {
      transitFeeds: { feedId: string }[];
      transitServiceStart: string;
    };
    expect(build.transitFeeds.map((f) => f.feedId)).toEqual(ids);
    expect(build.transitServiceStart).toBe(`-P${GRAPH_DAYS_BACK}D`);
    const scripts = readFileSync(join(root, 'scripts/feeds.sh'), 'utf8');
    expect(/^CITIES=\((.*)\)$/m.exec(scripts)?.[1]?.split(' ')).toEqual(ids);
  });
});
