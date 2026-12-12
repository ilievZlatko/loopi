import { receiptEmail, type ReceiptOrder } from './receipt-email';

const order: ReceiptOrder = {
  number: 'LP-4F7K-2941',
  productCode: 'H1',
  riders: 3,
  unitPriceCents: 120,
  totalCents: 360,
  paymentLabel: 'Test card ·· 4242',
  paidAt: new Date('2026-12-12T07:05:00Z'),
};

describe('receiptEmail', () => {
  it('lists the ticket, total, payment, Sofia time and order number', () => {
    const mail = receiptEmail('ana@example.com', 'en', order);
    expect(mail.to).toBe('ana@example.com');
    expect(mail.subject).toBe('Your Loopi receipt, LP-4F7K-2941');
    expect(mail.text).toContain('1 hour × 3   €1.20 × 3');
    expect(mail.text).toContain('Total: €3.60');
    expect(mail.text).toContain('Paid with: Test card ·· 4242');
    expect(mail.text).toContain('09:05');
    expect(mail.text).toContain('Test payment: no money was taken.');
  });

  it('is in Bulgarian for a Bulgarian account', () => {
    const mail = receiptEmail('ana@example.com', 'bg', order);
    expect(mail.subject).toBe('Разписка от Loopi, LP-4F7K-2941');
    expect(mail.text).toContain('1 час × 3');
    expect(mail.text).toContain('Общо: €3.60');
  });
});
