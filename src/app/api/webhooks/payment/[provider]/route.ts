import { NextResponse } from "next/server";
import { getPaymentProvider } from "@/lib/payments";
import { applyPaymentWebhookOutcome } from "@/lib/orders";

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider } = await context.params;
    const activeProvider = getPaymentProvider();

    if (provider.toLowerCase() !== activeProvider.key.toLowerCase()) {
      return NextResponse.json({ error: "Payment provider mismatch" }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const verified = await activeProvider.verifyNotification(body);

    const result = await applyPaymentWebhookOutcome({
      orderId: verified.orderId,
      outcome: verified.outcome,
      provider: activeProvider.key,
      providerRef: verified.providerRef,
      eventId: verified.eventId,
    });

    if (!result.ok) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("Webhook processing error:", err);
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
}

