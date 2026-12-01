export type PaymentProviderKey = "MOCK" | "REDSYS" | "STRIPE";

export interface CreatePaymentResult {
  provider: PaymentProviderKey;
  mode: "redirect" | "embedded";
  redirectUrl?: string;
  formFields?: Record<string, string>;
  clientSecret?: string;
  providerRef: string;
}

export interface PaymentWebhookOutcome {
  orderId: string;
  outcome: "PAID" | "FAILED" | "CANCELLED";
  providerRef: string;
  eventId: string;
}

export interface PaymentProvider {
  readonly key: PaymentProviderKey;
  createPayment(order: {
    id: string;
    orderNumber: string;
    totalCents: number;
    customerEmail: string;
    paymentMethodHint: string | null;
  }): Promise<CreatePaymentResult>;
  verifyNotification(payload: unknown): Promise<PaymentWebhookOutcome>;
  verifyReturn?(params: Record<string, string>): Promise<{ valid: boolean; orderId?: string }>;
  refund?(order: { id: string; paymentRef: string | null; totalCents: number }): Promise<{
    ok: boolean;
    refundRef?: string;
  }>;
}

