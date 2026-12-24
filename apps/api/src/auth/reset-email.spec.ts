import { Locale } from '../users/user.dto';
import { resetEmail } from './reset-email';

describe('resetEmail', () => {
  it('has the code and how long it works in every language', () => {
    const mails = Object.values(Locale).map((l) => resetEmail('a@example.com', l, '123456', 30));
    for (const mail of mails) {
      expect(mail.to).toBe('a@example.com');
      expect(mail.text).toContain('123456');
      expect(mail.text).toContain('30');
    }
    expect(new Set(mails.map((m) => m.subject)).size).toBe(4);
  });
});
