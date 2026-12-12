/** How the rider pays. Only test methods until launch (CLAUDE.md, Safety). */
export enum PaymentMethod {
  /** The fake provider's card that always pays. */
  TestCard = 'test_card',
  /** The fake provider's card that is always declined. */
  TestCardDeclined = 'test_card_declined',
}

export interface ChargeRequest {
  amountCents: number;
  method: PaymentMethod;
  /** Our order ID, so a provider can refuse a second charge for it. */
  orderId: string;
}

/** A way to pay the provider offers the rider, as listed in Payment methods. */
export interface ProviderMethod {
  method: PaymentMethod;
  /** Card brand, such as `visa`. */
  brand: string;
  last4: string;
  /** MM/YY. */
  expires: string;
  /** What receipts show, such as "Test card ·· 4242". */
  label: string;
}

export type ChargeResult =
  { status: 'paid'; reference: string; label: string } | { status: 'declined' };

/** Takes payments. The fake provider now; Stripe test mode can come later. */
export abstract class PaymentProvider {
  abstract readonly name: string;
  abstract charge(request: ChargeRequest): Promise<ChargeResult>;
  /** The methods the rider can pay with, the usual first. */
  abstract methods(): ProviderMethod[];
}

const TEST_METHODS: ProviderMethod[] = [
  {
    method: PaymentMethod.TestCard,
    brand: 'visa',
    last4: '4242',
    expires: '12/30',
    label: 'Test card ·· 4242',
  },
  {
    method: PaymentMethod.TestCardDeclined,
    brand: 'visa',
    last4: '0002',
    expires: '12/30',
    label: 'Declined test card ·· 0002',
  },
];

/** Pays or declines by test card, without any money or card data. */
export class FakePaymentProvider extends PaymentProvider {
  readonly name = 'fake';
  /** Charges made, for tests: a double charge would show up here. */
  readonly charges: ChargeRequest[] = [];

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    this.charges.push(request);
    if (request.method === PaymentMethod.TestCardDeclined) return { status: 'declined' };
    return { status: 'paid', reference: `fake_${request.orderId}`, label: TEST_METHODS[0]!.label };
  }

  methods(): ProviderMethod[] {
    return TEST_METHODS;
  }
}
