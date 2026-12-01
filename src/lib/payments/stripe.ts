import type { PaymentProvider } from "./types";

/** Stripe fallback implementation arrives in Phase 5. */
export class StripePaymentProviderStub implements PaymentProvider {
  readonly key = "STRIPE" as const;

  async createPayment(): Promise<never> {
    throw new Error("Stripe provider is scheduled for Phase 5. Set PAYMENT_PROVIDER=mock in dev.");
  }

  async verifyNotification(): Promise<never> {
    throw new Error("Stripe webhook verification is scheduled for Phase 5.");
  }
}

