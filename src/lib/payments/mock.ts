import { z } from "zod";
import type {
  CreatePaymentResult,
  PaymentProvider,
  PaymentWebhookOutcome,
} from "./types";

const MockWebhookSchema = z.object({
  orderId: z.string().min(1),
  outcome: z.enum(["PAID", "FAILED", "CANCELLED"]),
  eventId: z.string().min(1).optional(),
});

export function isMockPaymentEnvironmentAllowed(): boolean {
  if (process.env.VERCEL_ENV === "production") return false;
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ALLOW_MOCK_PAYMENTS === "true";
}

export class MockPaymentProvider implements PaymentProvider {
  readonly key = "MOCK" as const;

  async createPayment(order: {
    id: string;
    orderNumber: string;
    totalCents: number;
  }): Promise<CreatePaymentResult> {
    if (!isMockPaymentEnvironmentAllowed()) {
      throw new Error("MockPaymentProvider is blocked in production");
    }
    return {
      provider: "MOCK",
      mode: "redirect",
      redirectUrl: `/checkout/mock-pay?orderId=${encodeURIComponent(order.id)}`,
      providerRef: `mock_${order.orderNumber}`,
    };
  }

  async verifyNotification(payload: unknown): Promise<PaymentWebhookOutcome> {
    if (!isMockPaymentEnvironmentAllowed()) {
      throw new Error("Mock webhook is blocked in production");
    }
    const parsed = MockWebhookSchema.parse(payload);
    return {
      orderId: parsed.orderId,
      outcome: parsed.outcome,
      providerRef: `mock_ref_${parsed.orderId}`,
      eventId: parsed.eventId ?? `mock_evt_${parsed.orderId}_${parsed.outcome}`,
    };
  }

  async refund(order: { id: string; paymentRef: string | null; totalCents: number }) {
    return {
      ok: true,
      refundRef: `mock_refund_${order.id}`,
    };
  }
}
