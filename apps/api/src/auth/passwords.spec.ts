import { hashPassword, normaliseEmail, passwordIsStrongEnough, verifyPassword } from './passwords';

describe('passwords', () => {
  it('normalises emails and refuses non-emails', () => {
    expect(normaliseEmail('  Ana@Example.COM ')).toBe('ana@example.com');
    for (const bad of [
      '',
      'ana',
      'ana@',
      'ana@example',
      'a b@example.com',
      `${'a'.repeat(250)}@x.co`,
    ]) {
      expect(normaliseEmail(bad)).toBeUndefined();
    }
  });

  it('wants 8 to 128 characters, not only spaces', () => {
    expect(passwordIsStrongEnough('1234567')).toBe(false);
    expect(passwordIsStrongEnough('12345678')).toBe(true);
    expect(passwordIsStrongEnough('        ')).toBe(false);
    expect(passwordIsStrongEnough('x'.repeat(129))).toBe(false);
    expect(passwordIsStrongEnough('пароласм')).toBe(true);
  });

  it('hashes with argon2id', async () => {
    const hash = await hashPassword('correct horse');
    expect(hash.startsWith('$argon2id$v=19$m=19456,t=2,p=1$')).toBe(true);
    await expect(verifyPassword('correct horse', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong', hash)).resolves.toBe(false);
    await expect(verifyPassword('x', 'not a hash')).resolves.toBe(false);
  });
});
