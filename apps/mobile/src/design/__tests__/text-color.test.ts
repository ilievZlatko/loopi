import { defaultColorClass } from '../components/Text';

describe('defaultColorClass', () => {
  it('adds the default text colour when none is given', () => {
    expect(defaultColorClass('')).toBe('text-text');
    expect(defaultColorClass('text-base text-center')).toBe('text-text');
  });

  it('leaves a given colour alone, so dark mode keeps it', () => {
    expect(defaultColorClass('text-base text-ink')).toBe('');
    expect(defaultColorClass('text-danger')).toBe('');
    expect(defaultColorClass('text-text-muted text-sm')).toBe('');
    expect(defaultColorClass('text-primary-text')).toBe('');
    expect(defaultColorClass('text-ink/60')).toBe('');
  });
});
