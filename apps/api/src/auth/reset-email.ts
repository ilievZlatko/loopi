import type { MailMessage } from '../mail/mailer';

/** The "forgot password" email, in the account's language. */
export function resetEmail(to: string, locale: string, code: string, minutes: number): MailMessage {
  if (locale === 'bg') {
    return {
      to,
      subject: 'Код за нова парола в Loopi',
      text:
        `Здравейте,\n\nКодът ви за нова парола в Loopi е ${code}. Валиден е ${minutes} минути.\n\n` +
        'Ако не сте поискали нова парола, не обръщайте внимание на този имейл. Паролата ви не е променена.\n\nLoopi\n',
    };
  }
  return {
    to,
    subject: 'Your Loopi password code',
    text:
      `Hi,\n\nYour code for a new Loopi password is ${code}. It works for ${minutes} minutes.\n\n` +
      "If you didn't ask for a new password, you can ignore this email. Your password hasn't changed.\n\nLoopi\n",
  };
}
