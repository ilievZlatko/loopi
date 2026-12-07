import { initials } from '@/features/shell/initials';

describe('initials', () => {
  it('uses the name, then the email', () => {
    expect(initials('Ana Petrova', 'a@b.co')).toBe('AP');
    expect(initials('Мария', null)).toBe('МА');
    expect(initials(null, 'ivan.georgiev@example.com')).toBe('IG');
    expect(initials('', null)).toBe('');
  });
});
