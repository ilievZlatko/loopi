import { spells, toLatin } from './latin-spelling';

describe('toLatin', () => {
  it.each([
    ['Ж.к. Гоце Делчев', 'Zh.k. Gotse Delchev'],
    ['Щъркелово гнездо', 'Shtarkelovo gnezdo'],
    ['София', 'Sofia'],
    ['Ул. Юндола', 'Ul. Yundola'],
    ['ДКЦ', 'DKTS'],
    ['Цар Борис ІІІ', 'Tsar Boris III'],
    ['Mall Варна 2', 'Mall Varna 2'],
  ])('spells %s', (bulgarian, latin) => {
    expect(toLatin(bulgarian)).toBe(latin);
  });
});

describe('spells', () => {
  it.each([
    ['OVTCHA KUPEL', 'Овча купел'],
    ['Pl. Makedoniia', 'Пл. Македония'],
    ['BLOKOVETE', 'Блоковете Каменар'],
  ])('%s is only a spelling of %s', (latin, bulgarian) => {
    expect(spells(latin, bulgarian)).toBe(true);
  });

  it.each([
    ['Sofia Airport', 'Летище София'],
    ['Serdica', 'Сердика'],
    ['Business Park', 'Бизнес парк'],
  ])('%s is a name of its own for %s', (latin, bulgarian) => {
    expect(spells(latin, bulgarian)).toBe(false);
  });
});
