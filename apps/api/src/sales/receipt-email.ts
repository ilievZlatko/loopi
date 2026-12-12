import type { MailMessage } from '../mail/mailer';

/** What a receipt email needs to know about one order. */
export interface ReceiptOrder {
  number: string;
  productCode: string;
  riders: number;
  unitPriceCents: number;
  totalCents: number;
  paymentLabel: string;
  paidAt: Date;
}

const NAMES: Record<string, { en: string; bg: string }> = {
  M30: { en: '30 minutes', bg: '30 минути' },
  H1: { en: '1 hour', bg: '1 час' },
  HALF: { en: 'Half day', bg: 'Половин ден' },
  DAY: { en: 'Full day', bg: 'Цял ден' },
  WEEK: { en: 'Week', bg: 'Седмица' },
  MONTH: { en: 'Month', bg: 'Месец' },
};

const euro = (cents: number) => `€${(cents / 100).toFixed(2)}`;

/**
 * The receipt for one purchase, in the account's language. Until launch
 * every payment is a test, and the email says so (project-scope.md, 10).
 */
export function receiptEmail(to: string, locale: string, order: ReceiptOrder): MailMessage {
  const bg = locale === 'bg';
  const name = NAMES[order.productCode]?.[bg ? 'bg' : 'en'] ?? order.productCode;
  const when = new Intl.DateTimeFormat(bg ? 'bg-BG' : 'en-GB', {
    timeZone: 'Europe/Sofia',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(order.paidAt);
  const line = `${name} × ${order.riders}`;
  if (bg) {
    return {
      to,
      subject: `Разписка от Loopi, ${order.number}`,
      text:
        `Здравейте,\n\nБлагодарим за покупката.\n\n` +
        `${line}   ${euro(order.unitPriceCents)} × ${order.riders}\n` +
        `Общо: ${euro(order.totalCents)}\n` +
        `Платено с: ${order.paymentLabel}\n` +
        `Дата: ${when}\n` +
        `Поръчка: ${order.number}\n\n` +
        'Тестово плащане: не са взети пари. Билетите още не са валидни в превозните средства.\n\nLoopi\n',
    };
  }
  return {
    to,
    subject: `Your Loopi receipt, ${order.number}`,
    text:
      `Hi,\n\nThanks for your purchase.\n\n` +
      `${line}   ${euro(order.unitPriceCents)} × ${order.riders}\n` +
      `Total: ${euro(order.totalCents)}\n` +
      `Paid with: ${order.paymentLabel}\n` +
      `Date: ${when}\n` +
      `Order: ${order.number}\n\n` +
      "Test payment: no money was taken. Tickets aren't valid on vehicles yet.\n\nLoopi\n",
  };
}
