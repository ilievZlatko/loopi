import { bestJourneyIndex, inBestOrder, type Rankable } from './best-journey';

const at = (minutes: number) => minutes * 60_000;
const j = (arriveMin: number, transfers: number, walkDistance: number, minutes = 20): Rankable => ({
  time: at(arriveMin),
  duration: at(minutes),
  transfers,
  walkDistance,
});

describe('bestJourneyIndex', () => {
  it.each<[string, Rankable[], number]>([
    ['no journeys', [], -1],
    ['one journey', [j(30, 0, 200)], 0],
    ['the earliest arrival', [j(35, 0, 200), j(30, 0, 200)], 1],
    ['the shorter of two that arrive together', [j(30, 2, 200, 60), j(30, 2, 200, 51)], 1],
    ['fewer changes, 4 min later', [j(30, 1, 200), j(34, 0, 200)], 1],
    ['fewer changes, exactly 5 min later', [j(30, 1, 200), j(35, 0, 200)], 1],
    ['fewer changes, 6 min later', [j(30, 1, 200), j(36, 0, 200)], 0],
    ['300 m less walking, 3 min later', [j(30, 0, 700), j(33, 0, 400)], 1],
    ['299 m less walking is not enough', [j(30, 0, 700), j(33, 0, 401)], 0],
    ['more changes is never easier', [j(30, 0, 900), j(32, 1, 900)], 0],
    [
      'of several easier ones, the earliest',
      [j(30, 2, 800), j(34, 0, 800), j(32, 1, 800), j(33, 2, 300)],
      2,
    ],
  ])('%s', (_, journeys, expected) => {
    expect(bestJourneyIndex(journeys)).toBe(expected);
  });
});

describe('inBestOrder', () => {
  it('puts the best first and the rest by arrival', () => {
    const list = [j(40, 0, 100), j(30, 1, 200), j(34, 0, 200), j(31, 1, 250)];
    expect(inBestOrder(list).map((x) => x.time / 60_000)).toEqual([34, 30, 31, 40]);
  });
});
