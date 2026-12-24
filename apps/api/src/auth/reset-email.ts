import type { MailMessage } from '../mail/mailer';
import { Locale } from '../users/user.dto';

type Text = (code: string, minutes: number) => { subject: string; text: string };

const TEXTS: Record<Locale, Text> = {
  [Locale.En]: (code, minutes) => ({
    subject: 'Your Loopi password code',
    text:
      `Hi,\n\nYour code for a new Loopi password is ${code}. It works for ${minutes} minutes.\n\n` +
      "If you didn't ask for a new password, you can ignore this email. Your password hasn't changed.\n\nLoopi\n",
  }),
  [Locale.Bg]: (code, minutes) => ({
    subject: 'Код за нова парола в Loopi',
    text:
      `Здравейте,\n\nКодът ви за нова парола в Loopi е ${code}. Валиден е ${minutes} минути.\n\n` +
      'Ако не сте поискали нова парола, не обръщайте внимание на този имейл. Паролата ви не е променена.\n\nLoopi\n',
  }),
  // "Дійсний 30 хв": the short form is right after any number.
  [Locale.Uk]: (code, minutes) => ({
    subject: 'Код для нового пароля в Loopi',
    text:
      `Вітаємо!\n\nВаш код для нового пароля в Loopi: ${code}. Він дійсний ${minutes} хв.\n\n` +
      'Якщо ви не просили новий пароль, просто проігноруйте цей лист. Ваш пароль не змінено.\n\nLoopi\n',
  }),
  [Locale.De]: (code, minutes) => ({
    subject: 'Ihr Code für ein neues Loopi-Passwort',
    text:
      `Guten Tag,\n\nIhr Code für ein neues Loopi-Passwort lautet ${code}. Er gilt ${minutes} Minuten.\n\n` +
      'Wenn Sie kein neues Passwort angefordert haben, können Sie diese E-Mail ignorieren. Ihr Passwort wurde nicht geändert.\n\nLoopi\n',
  }),
};

/** The "forgot password" email, in the account's language. */
export function resetEmail(to: string, locale: Locale, code: string, minutes: number): MailMessage {
  return { to, ...TEXTS[locale](code, minutes) };
}
