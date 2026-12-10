import { cleanName } from '../account';

describe('cleanName', () => {
  it('tidies the name and clears an empty one', () => {
    expect(cleanName('  Ana   Petrova ')).toBe('Ana Petrova');
    expect(cleanName('   ')).toBeNull();
    expect(cleanName('x'.repeat(120))).toHaveLength(100);
  });
});
