import { Locale } from '../users/user.dto';
import { feedName } from './feed-names';

const both = (name: string, english?: string) => [
  feedName({ name, english }, Locale.Bg),
  feedName({ name, english }, Locale.En),
];

describe('feedName', () => {
  it.each([
    ['КАТЕДРАЛАТА / ЗА ЖПГ, КК / KATEDRALATA', 'Катедралата', 'Katedralata'],
    ['ЦЕНТРАЛНА ПОЩА  / TSENTRALNA POSHTA', 'Централна поща', 'Tsentralna poshta'],
    ['ДЕВНЯ /ЗА КВАРТАЛИ/ DEVNYA', 'Девня', 'Devnya'],
    ['ЖП. ГАРА / ZHP. GARA', 'ЖП гара', 'Railway Station'],
    ['ВСУ / ЗА ВАРНА / VSU', 'ВСУ', 'VSU'],
    ['МЕДИЦИНСКИ К-С / ЗА ПОЧИВКА / MEDITSINSKI K-S', 'Медицински к-с', 'Meditsinski k-s'],
    ['БЛ. 22 - ПРИСТИГАЩИ / BL. 22', 'Бл. 22', 'Bl. 22'],
    ['ЗОРА / ЗЛАТНИ ПЯСЪЦИ / ЗА ПАНОРАМА / ZORA / ZLATNI PYASATSI', 'Зора', 'Zora'],
    // The feed's Latin is another stop's name.
    ['ЛОКОМОТИВНО ДЕПО / ЗА КК / UL. DEVNYA', 'Локомотивно депо', 'Lokomotivno depo'],
  ])('reads Varna’s %s', (raw, bg, en) => {
    expect(both(raw)).toEqual([bg, en]);
  });

  it.each([
    ['Банево, Център / Banevo, Tsentar', 'Банево, Център', 'Banevo, Tsentar'],
    ['Автогара Запад / Bus Station Zapad', 'Автогара Запад', 'Bus Station Zapad'],
    ['сп. Димитър Димов', 'Сп. Димитър Димов', 'Sp. Dimitar Dimov'],
  ])('reads Burgas’s %s', (raw, bg, en) => {
    expect(both(raw)).toEqual([bg, en]);
  });

  it.each([
    ['Прослав - последна', 'Прослав', 'Proslav'],
    ['кв. Коматево - последна спирка', 'Кв. Коматево', 'Kv. Komatevo'],
    ['кв. Беломорски - последна спирка\u2884', 'Кв. Беломорски', 'Kv. Belomorski'],
    ['Прослав 2 -Училище', 'Прослав 2 - Училище', 'Proslav 2 - Uchilishte'],
    ['ул. П.Д.Петков', 'Ул. П.Д. Петков', 'Ul. P.D. Petkov'],
    ['бл.21', 'Бл. 21', 'Bl. 21'],
    ['ПУ - бул. България', 'ПУ - бул. България', 'PU - bul. Bulgaria'],
  ])('reads Plovdiv’s %s', (raw, bg, en) => {
    expect(both(raw)).toEqual([bg, en]);
  });

  it.each([
    [
      'БЛ. 5 Ж.К. МЛАДОСТ-1',
      'BL. 5 ZH.K. MLADOST-1',
      'Бл. 5 ж.к. Младост-1',
      'Bl. 5 zh.k. Mladost-1',
    ],
    ['УЛ. 9 - ПО ЖЕЛАНИЕ', 'UL. 9 - PO ZHELANIE', 'Ул. 9', 'Ul. 9'],
    [
      'МЕТРОСТАНЦИЯ БЕСАРАБИЯ (4) (B)',
      'Besarabia metro station',
      'Метростанция Бесарабия',
      'Besarabia metro station',
    ],
    ['Ж.К. ЛЮЛИН-3 - УХО', undefined, 'Ж.к. Люлин-3 - Ухо', 'Zh.k. Lyulin-3 - Uho'],
    ['ж.к. Люлин -5', undefined, 'Ж.к. Люлин-5', 'Zh.k. Lyulin-5'],
    ['144-ТО СОУ', '144-TO SOU', '144-то СОУ', '144-to SOU'],
    ['БУЛ. Д-Р Г. М. ДИМИТРОВ', undefined, 'Бул. д-р Г. М. Димитров', 'Bul. d-r G. M. Dimitrov'],
    ['УЛ. ВРЪХ МАНЧО', undefined, 'Ул. Връх Манчо', 'Ul. Vrah Mancho'],
    ['МОСТА НА ВЛАДАЙСКА РЕКА', undefined, 'Моста на Владайска река', 'Mosta na Vladayska reka'],
    ['Кв.Горна баня', undefined, 'Кв. Горна баня', 'Kv. Gorna banya'],
    ['МЛАДОСТ III', 'Mladost III', 'Младост III', 'Mladost III'],
    ['ЛЕТИЩЕ СОФИЯ', 'Sofia Airport', 'Летище София', 'Sofia Airport'],
  ])('reads Sofia’s %s', (raw, english, bg, en) => {
    expect(both(raw, english)).toEqual([bg, en]);
  });

  it('gives Ukrainian the Bulgarian names and German the Latin ones', () => {
    const feed = { name: 'СЕРДИКА', english: 'Serdica' };
    expect(feedName(feed, Locale.Uk)).toBe('Сердика');
    expect(feedName(feed, Locale.De)).toBe('Serdica');
  });

  it('writes a word with stray Latin letters in Cyrillic throughout', () => {
    // "Шкoлa" here has a Latin "o" and "a".
    expect(both('Шк\u006fл\u0061 МВР')).toEqual(['Школа МВР', 'Shkola MVR']);
  });

  it('keeps a note that is the whole name, and an empty name', () => {
    expect(both('ПО ЖЕЛАНИЕ')[0]).toBe('По желание');
    expect(both('')).toEqual(['', '']);
  });
});
