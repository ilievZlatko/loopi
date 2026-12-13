import { NO_FAVOURITES, parseFavourites, pickFavourites, toggled } from '../favourites';

describe('toggled', () => {
  it('adds a new favourite last and removes one in place', () => {
    const start = { lines: ['a', 'b'], stops: ['s'] };
    expect(toggled(start, 'lines', 'c', true)).toEqual({ lines: ['a', 'b', 'c'], stops: ['s'] });
    expect(toggled(start, 'lines', 'a', false)).toEqual({ lines: ['b'], stops: ['s'] });
    expect(toggled(start, 'stops', 't', true)).toEqual({ lines: ['a', 'b'], stops: ['s', 't'] });
  });

  it('never doubles one, and leaves the input alone', () => {
    const start = { lines: ['a'], stops: [] };
    expect(toggled(start, 'lines', 'a', true)).toEqual({ lines: ['a'], stops: [] });
    expect(toggled(start, 'stops', 'x', false)).toEqual(start);
    expect(start).toEqual({ lines: ['a'], stops: [] });
  });
});

describe('pickFavourites', () => {
  const lines = [{ id: '1' }, { id: '7' }, { id: '9' }];

  it('keeps the starred order and skips ids no longer in the list', () => {
    expect(pickFavourites(lines, ['9', 'gone', '1'])).toEqual([{ id: '9' }, { id: '1' }]);
  });

  it('is empty without favourites or items', () => {
    expect(pickFavourites(lines, [])).toEqual([]);
    expect(pickFavourites([], ['1'])).toEqual([]);
  });
});

describe('parseFavourites', () => {
  it('reads a kept copy', () => {
    expect(parseFavourites('{"lines":["1:TASRUD_2"],"stops":["1:1000"]}')).toEqual({
      lines: ['1:TASRUD_2'],
      stops: ['1:1000'],
    });
  });

  it('drops anything that is not a list of ids', () => {
    expect(parseFavourites('{"lines":[1,"a",null],"stops":"x"}')).toEqual({
      lines: ['a'],
      stops: [],
    });
  });

  it('gives nothing for a missing or broken copy', () => {
    expect(parseFavourites(null)).toBeUndefined();
    expect(parseFavourites('not json')).toBeUndefined();
    expect(NO_FAVOURITES).toEqual({ lines: [], stops: [] });
  });
});
