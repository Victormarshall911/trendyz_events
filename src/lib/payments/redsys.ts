import type { PaymentProvider } from "./types";

/** Redsys implementation arrives in Phase 5. */
export class RedsysPaymentProviderStub implements PaymentProvider {
  readonly key = "REDSYS" as const;

  async createPayment(): Promise<never> {
    throw new Error("Redsys provider is scheduled for Phase 5. Set PAYMENT_PROVIDER=mock in dev.");
  }

  async verifyNotification(): Promise<never> {
    throw new Error("Redsys webhook verification is scheduled for Phase 5.");
  }
}

