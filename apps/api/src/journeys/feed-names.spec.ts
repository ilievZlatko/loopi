import { Locale } from '../users/user.dto';
import { feedName } from './feed-names';

describe('feedName', () => {
  it.each([
    ['КАТЕДРАЛАТА / ЗА ЖПГ, КК / KATEDRALATA', 'Катедралата', 'Katedralata'],
    ['ЦЕНТРАЛНА ПОЩА  / TSENTRALNA POSHTA', 'Централна Поща', 'Tsentralna Poshta'],
    ['ДЕВНЯ /ЗА КВАРТАЛИ/ DEVNYA', 'Девня', 'Devnya'],
    ['ЖП. ГАРА / ZHP. GARA', 'Жп. Гара', 'Zhp. Gara'],
    ['ВСУ / ЗА ВАРНА / VSU', 'ВСУ', 'VSU'],
    ['МЕДИЦИНСКИ К-С / ЗА ПОЧИВКА / MEDITSINSKI K-S', 'Медицински К-С', 'Meditsinski K-S'],
    [
      'МАДАРА  ЗЛАТНИ ПЯСЪЦИ / ЗА РЕПУБЛИКА / MADARA ( ZLATNI PYASATSI)',
      'Мадара Златни Пясъци',
      'Madara ( Zlatni Pyasatsi)',
    ],
  ])('tidies %s', (raw, bg, en) => {
    expect(feedName(raw, Locale.Bg)).toBe(bg);
    expect(feedName(raw, Locale.En)).toBe(en);
  });

  it('keeps headsigns that are already in normal case', () => {
    const raw = 'ЖП Гара - Елпром / Railway Station - Elprom';
    expect(feedName(raw, Locale.Bg)).toBe('ЖП Гара - Елпром');
    expect(feedName(raw, Locale.En)).toBe('Railway Station - Elprom');
  });

  it('falls back to the Bulgarian name when there is no Latin one', () => {
    expect(feedName('ОБРЪЩАЧ 39 / ЗА ПОЧИВКА', Locale.En)).toBe('Обръщач 39');
    expect(feedName('Origin', Locale.En)).toBe('Origin');
  });
});
