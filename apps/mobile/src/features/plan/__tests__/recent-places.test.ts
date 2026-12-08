import type { Place } from '@loopi/api-client';

import { memoryStorage } from '@/core/session/storage';

import { addRecent, createRecentPlaces, parseRecents, RECENT_PLACES } from '../recent-places';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const place = (id: string): Place => ({
  id,
  name: `Place ${id}`,
  address: 'Varna',
  lat: 43.2,
  lon: 27.9,
});

describe('addRecent', () => {
  it('puts the newest first and drops an older copy', () => {
    const list = [place('a'), place('b'), place('c')];
    expect(addRecent(list, place('b')).map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('keeps at most the limit', () => {
    let list: Place[] = [];
    for (let i = 0; i < RECENT_PLACES + 3; i++) list = addRecent(list, place(String(i)));
    expect(list).toHaveLength(RECENT_PLACES);
    expect(list[0]?.id).toBe(String(RECENT_PLACES + 2));
  });
});

describe('parseRecents', () => {
  it('reads what was stored and skips anything else', () => {
    const stored = JSON.stringify([place('a'), { id: 1 }, 'x', { ...place('b'), extra: true }]);
    expect(parseRecents(stored)).toEqual([place('a'), place('b')]);
  });

  it('gives none for missing or broken values', () => {
    expect(parseRecents(null)).toEqual([]);
    expect(parseRecents('{oops')).toEqual([]);
    expect(parseRecents('{"id":"a"}')).toEqual([]);
  });
});

describe('recent places store', () => {
  it('loads, remembers and clears on the phone', async () => {
    const storage = memoryStorage({ 'loopi.recentPlaces': JSON.stringify([place('a')]) });
    const store = createRecentPlaces(storage);
    await store.getState().load();
    expect(store.getState().places.map((p) => p.id)).toEqual(['a']);

    store.getState().remember(place('b'));
    expect(store.getState().places.map((p) => p.id)).toEqual(['b', 'a']);
    await flush();
    expect(parseRecents(storage.values.get('loopi.recentPlaces') ?? null)).toHaveLength(2);

    store.getState().clear();
    await flush();
    expect(store.getState().places).toEqual([]);
    expect(storage.values.has('loopi.recentPlaces')).toBe(false);
  });

  it('keeps a place chosen before loading finished', async () => {
    const storage = memoryStorage({ 'loopi.recentPlaces': JSON.stringify([place('a')]) });
    const store = createRecentPlaces(storage);
    store.getState().remember(place('b'));
    await store.getState().load();
    await flush();
    expect(store.getState().places.map((p) => p.id)).toEqual(['b', 'a']);
    expect(parseRecents(storage.values.get('loopi.recentPlaces') ?? null)).toHaveLength(2);
  });
});
