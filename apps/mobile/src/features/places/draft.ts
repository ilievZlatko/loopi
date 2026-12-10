import type { Place, SavedPlace, SavedPlaceKind } from '@loopi/api-client';
import { create } from 'zustand';

/** The place being added or changed, shared by the editor, search and map. */
export interface PlaceDraft {
  id?: string;
  kind: SavedPlaceKind;
  name: string;
  location?: Place;
  start: (from?: SavedPlace, kind?: SavedPlaceKind) => void;
  set: (change: Partial<Pick<PlaceDraft, 'kind' | 'name' | 'location'>>) => void;
}

export const usePlaceDraft = create<PlaceDraft>((set) => ({
  kind: 'other',
  name: '',
  start: (from, kind = 'other') =>
    set(
      from
        ? {
            id: from.id,
            kind: from.kind,
            name: from.kind === 'other' ? from.name : '',
            location: {
              id: `saved:${from.id}`,
              // The stored address already starts with the place's own
              // name, so it stands alone and saves back unchanged.
              name: from.address || from.name,
              address: '',
              lat: from.lat,
              lon: from.lon,
            },
          }
        : { id: undefined, kind, name: '', location: undefined },
    ),
  set: (change) => set(change),
}));
