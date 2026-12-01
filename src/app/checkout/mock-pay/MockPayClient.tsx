"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Wordmark } from "@/components/brand/Wordmark";
import { formatEur } from "@/lib/pricing";

export function MockPayClient({
  orderId,
  orderNumber,
  totalCents,
  paymentMethodHint,
  customerName,
}: {
  orderId: string;
  orderNumber: string;
  totalCents: number;
  paymentMethodHint: string | null;
  customerName: string;
}) {
  const router = useRouter();
  const [busyAction, setBusyAction] = useState<"PAID" | "FAILED" | "CANCELLED" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const triggerWebhook = async (outcome: "PAID" | "FAILED" | "CANCELLED") => {
    if (busyAction) return;
    setBusyAction(outcome);
    setError(null);
    try {
      const res = await fetch("/api/webhooks/payment/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          outcome,
          eventId: `mock_${orderId}_${outcome}_${Date.now()}`,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Webhook failed");
      }

      if (outcome === "PAID") {
        router.push(`/order/${encodeURIComponent(orderId)}`);
      } else if (outcome === "FAILED") {
        router.push("/checkout?paymentError=failed");
      } else {
        router.push("/checkout?paymentError=cancelled");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach mock webhook");
      setBusyAction(null);
    }
  };

  return (
    <div className="mx-auto max-w-[520px] px-4 py-10">
      <div className="rounded-[24px] border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between gap-3">
          <Wordmark size="badge" />
          <div className="inline-flex items-center gap-2 rounded-full bg-palm px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-on-palm">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dev Payment Simulator</span>
          </div>
        </div>

        <h1 className="mt-4 font-display text-2xl font-extrabold text-ink">
          Mock Gateway · {orderNumber}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Customer: <strong className="text-ink">{customerName}</strong> · Method:{" "}
          <strong className="text-ink">{paymentMethodHint ?? "CARD"}</strong>
        </p>

        <div className="mt-5 rounded-2xl border border-line bg-canvas p-4 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">Amount due</p>
          <p className="mt-1 font-display text-4xl font-extrabold text-ink tabular-nums">
            {formatEur(totalCents)}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Actions below invoke the signed server webhook before redirecting.
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-status-error-bg px-3 py-2 text-sm font-semibold text-status-error">
            {error}
          </p>
        )}

        <div className="mt-6 space-y-3">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={busyAction !== null}
            onClick={() => triggerWebhook("PAID")}
          >
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>
              {busyAction === "PAID" ? "Confirming webhook..." : "Approve payment"}
            </span>
          </Button>

          <Button
            variant="danger"
            size="lg"
            fullWidth
            disabled={busyAction !== null}
            onClick={() => triggerWebhook("FAILED")}
          >
            <XCircle className="h-5 w-5" aria-hidden="true" />
            <span>
              {busyAction === "FAILED" ? "Simulating decline..." : "Simulate declined payment"}
            </span>
          </Button>

          <Button
            variant="secondary"
            size="md"
            fullWidth
            disabled={busyAction !== null}
            onClick={() => triggerWebhook("CANCELLED")}
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Cancel &amp; return to checkout</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

