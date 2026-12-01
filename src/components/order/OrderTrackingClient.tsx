"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Phone,
  Share2,
  MapPin,
  RotateCcw,
  AlertCircle,
  XCircle,
  Hourglass,
  ArrowRight,
  Store,
  Bike,
} from "lucide-react";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Wordmark } from "@/components/brand/Wordmark";
import { ConfettiBurst } from "@/components/order/ConfettiBurst";
import { en } from "@/i18n/en";
import { formatEur } from "@/lib/pricing";
import { useCartStore } from "@/store/cart";
import { useGuestStore } from "@/store/guest";

export interface PublicOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  type: "DELIVERY" | "PICKUP";
  customerName: string;
  deliveryAddress: string | null;
  deliveryPostcode: string | null;
  pickupAddress: string;
  restaurantPhone: string;
  scheduledForIso: string | null;
  estimatedReadyLabel: string;
  isScheduled: boolean;
  subtotalCents: number;
  deliveryFeeCents: number;
  vatIncludedCents: number;
  totalCents: number;
  paymentStatus: string;
  paymentMethodHint: string | null;
  expiresAtIso: string;
  paidAtIso: string | null;
  createdAtIso: string;
  items: Array<{
    id: string;
    menuItemId: string | null;
    name: string;
    unitPriceCents: number;
    quantity: number;
    selectedOptions: Array<{
      groupId: string;
      groupName: string;
      optionId: string;
      optionName: string;
      priceDeltaCents: number;
    }>;
    customerNote: string | null;
    lineTotalCents: number;
  }>;
}

const FINAL_STATUSES = new Set(["COMPLETED", "CANCELLED", "EXPIRED", "PAYMENT_FAILED"]);

function formatCountdown(msLeft: number): string {
  const totalSec = Math.max(0, Math.floor(msLeft / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function OrderTrackingClient({
  initialOrder,
  mockPayAllowed,
}: {
  initialOrder: PublicOrderDto;
  mockPayAllowed: boolean;
}) {
  const router = useRouter();
  const [order, setOrder] = useState<PublicOrderDto>(initialOrder);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const handledPaidRef = useRef(false);

  const clearCart = useCartStore((s) => s.clearCart);
  const replaceWithReorder = useCartStore((s) => s.replaceWithReorder);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const lastOrder = useGuestStore((s) => s.lastOrder);
  const saveLastOrder = useGuestStore((s) => s.saveLastOrder);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Clear cart and persist lastOrder snapshot once when verified PAID
  useEffect(() => {
    if (order.paymentStatus !== "PAID" || handledPaidRef.current) return;
    handledPaidRef.current = true;

    if (lastOrder?.orderId !== order.id) {
      clearCart();
      const firstItem = order.items[0];
      const summaryLine =
        order.items.length === 1 && firstItem
          ? `${firstItem.quantity}x ${firstItem.name}`
          : `${order.items.reduce((s, i) => s + i.quantity, 0)} items · ${firstItem?.name ?? "Meal"}`;

      const reorderItems = order.items
        .filter((i) => Boolean(i.menuItemId))
        .map((i) => ({
          menuItemId: i.menuItemId as string,
          slug: i.name.toLowerCase().replace(/\s+/g, "-"),
          name: i.name,
          imageUrl: null,
          basePriceCents:
            i.unitPriceCents -
            i.selectedOptions.reduce((sum, opt) => sum + opt.priceDeltaCents, 0),
          quantity: i.quantity,
          selectedOptions: i.selectedOptions,
          customerNote: i.customerNote ?? undefined,
        }));

      saveLastOrder({
        orderId: order.id,
        orderNumber: order.orderNumber,
        totalCents: order.totalCents,
        fulfillmentType: order.type,
        summaryLine,
        items: reorderItems,
        orderedAtIso: order.paidAtIso ?? order.createdAtIso,
      });
    }
  }, [order, lastOrder?.orderId, clearCart, saveLastOrder]);

  // Countdown tick while PENDING_PAYMENT
  useEffect(() => {
    if (order.paymentStatus !== "PENDING") return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [order.paymentStatus]);

  // Poll GET /api/orders/[id] every 10s while visible and non-final
  useEffect(() => {
    if (FINAL_STATUSES.has(order.status)) return;

    const poll = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const fresh: PublicOrderDto = await res.json();
          setOrder(fresh);
        }
      } catch {
        // Ignore transient network errors during poll
      }
    };

    const intervalId = window.setInterval(poll, 10_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void poll();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [order.id, order.status]);

  const handleOrderAgain = (goToCheckout = false) => {
    const reorderItems = order.items
      .filter((i) => Boolean(i.menuItemId))
      .map((i) => ({
        menuItemId: i.menuItemId as string,
        slug: i.name.toLowerCase().replace(/\s+/g, "-"),
        name: i.name,
        imageUrl: null,
        basePriceCents:
          i.unitPriceCents -
          i.selectedOptions.reduce((sum, opt) => sum + opt.priceDeltaCents, 0),
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
        customerNote: i.customerNote ?? undefined,
      }));
    if (reorderItems.length === 0) return;
    replaceWithReorder(reorderItems, order.type);
    if (goToCheckout) {
      router.push("/checkout");
    } else {
      setDrawerOpen(true);
      router.push("/menu");
    }
  };

  const shareUrl =
    typeof window !== "undefined"
      ? window.location.href
      : `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/order/${order.id}`;
  const whatsappText = encodeURIComponent(
    `TRENDYZ EVENTS N KITCHEN order ${order.orderNumber} (${order.type.toLowerCase()}) — track here: ${shareUrl}`
  );
  const whatsappHref = `https://wa.me/?text=${whatsappText}`;

  const steps =
    order.type === "DELIVERY" ? en.tracking.deliverySteps : en.tracking.pickupSteps;
  const activeStepIdx = Math.max(
    0,
    steps.findIndex((s) => s.key === order.status)
  );

  const msToExpire = new Date(order.expiresAtIso).getTime() - nowMs;

  return (
    <div className="mx-auto max-w-[720px] px-4 py-8 pb-16 md:px-6">
      {/* Status Hero Card */}
      {order.paymentStatus === "PAID" && (
        <section className="rounded-[24px] border border-line bg-surface p-6 text-center shadow-[var(--shadow-card)]">
          <div className="mb-3 flex justify-center">
            <Wordmark size="badge" />
          </div>
          <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-open-bg text-status-open">
            <ConfettiBurst />
            <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
          </div>

          <h1 className="mt-4 font-display text-[30px] font-extrabold leading-tight text-ink md:text-[36px]">
            {en.tracking.confirmedTitle}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">{en.tracking.confirmedSub}</p>

          <div className="mt-5 grid gap-3 rounded-2xl border border-line bg-canvas p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                Order number
              </p>
              <p className="mt-0.5 font-display text-3xl font-extrabold text-forest tabular-nums">
                {order.orderNumber}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                {order.type === "DELIVERY" ? "Delivering for" : en.tracking.collectFor}
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-ink">
                {order.customerName}
              </p>
            </div>
          </div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-subtle px-4 py-2 text-sm font-bold text-ink">
            <Clock className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>
              {en.tracking.estimatedTime}: {order.estimatedReadyLabel}
            </span>
          </div>
        </section>
      )}

      {order.paymentStatus === "PENDING" && (
        <section className="rounded-[24px] border border-status-closed/35 bg-surface p-6 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-closed-bg text-status-closed">
            <Hourglass className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">
            {en.tracking.pendingTitle}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">{en.tracking.pendingSub}</p>
          <p className="mt-4 font-display text-2xl font-extrabold text-status-closed tabular-nums">
            Expires in {formatCountdown(msToExpire)}
          </p>
          <p className="mt-1 text-xs font-semibold text-ink-muted">
            Order {order.orderNumber} · {formatEur(order.totalCents)}
          </p>
          {mockPayAllowed && (
            <div className="mt-5">
              <LinkButton
                href={`/checkout/mock-pay?orderId=${encodeURIComponent(order.id)}`}
                variant="primary"
                size="lg"
              >
                <span>Complete payment</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            </div>
          )}
        </section>
      )}

      {(order.paymentStatus === "FAILED" ||
        order.paymentStatus === "CANCELLED" ||
        order.paymentStatus === "EXPIRED") && (
        <section className="rounded-[24px] border border-status-error/30 bg-surface p-6 text-center shadow-[var(--shadow-card)]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-error-bg text-status-error">
            {order.paymentStatus === "EXPIRED" ? (
              <AlertCircle className="h-8 w-8" aria-hidden="true" />
            ) : (
              <XCircle className="h-8 w-8" aria-hidden="true" />
            )}
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">
            {order.paymentStatus === "EXPIRED"
              ? en.tracking.expiredTitle
              : order.paymentStatus === "CANCELLED"
                ? en.tracking.cancelledTitle
                : en.tracking.failedTitle}
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {order.paymentStatus === "EXPIRED"
              ? en.tracking.expiredSub
              : order.paymentStatus === "CANCELLED"
                ? en.tracking.cancelledSub
                : en.tracking.failedSub}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {order.paymentStatus === "EXPIRED" ? (
              <Button variant="primary" size="lg" onClick={() => handleOrderAgain(true)}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{en.tracking.orderAgain}</span>
              </Button>
            ) : (
              <LinkButton href="/checkout" variant="primary" size="lg">
                {en.tracking.tryAnotherMethod}
              </LinkButton>
            )}
            <LinkButton href="/menu" variant="secondary" size="lg">
              Back to menu
            </LinkButton>
          </div>
        </section>
      )}

      {/* Live Progress Stepper (when paid / active) */}
      {order.paymentStatus === "PAID" && (
        <section className="mt-5 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Live status</h2>
            <Badge tone="forest">
              {order.type === "DELIVERY" ? "Delivery" : "Pickup"}
            </Badge>
          </div>

          <ol className="mt-4 space-y-3">
            {steps.map((step, idx) => {
              const reached = idx <= activeStepIdx;
              const isCurrent = idx === activeStepIdx;
              return (
                <li key={step.key} className="flex items-center gap-3.5">
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-extrabold tabular-nums ${
                      reached
                        ? "border-forest bg-forest text-on-forest"
                        : "border-line bg-canvas text-ink-muted"
                    }`}
                  >
                    {reached ? "✓" : idx + 1}
                  </span>
                  <div className="flex flex-1 items-center justify-between">
                    <span
                      className={`text-base ${
                        isCurrent
                          ? "font-extrabold text-ink"
                          : reached
                            ? "font-semibold text-ink"
                            : "font-medium text-ink-muted"
                      }`}
                    >
                      {step.label}
                    </span>
                    {isCurrent && order.status !== "COMPLETED" && (
                      <span className="text-xs font-bold uppercase tracking-wider text-status-open">
                        Current
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Action Buttons */}
          <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
            <a
              href={en.brand.phoneHref}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line-input bg-canvas px-4 text-sm font-bold text-ink transition-colors hover:bg-subtle"
            >
              <Phone className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{en.tracking.callRestaurant}</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line-input bg-canvas px-4 text-sm font-bold text-ink transition-colors hover:bg-subtle"
            >
              <Share2 className="h-4 w-4 text-forest" aria-hidden="true" />
              <span>{en.tracking.shareWhatsApp}</span>
            </a>

            {order.type === "PICKUP" && (
              <a
                href={en.brand.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-line-input bg-canvas px-4 text-sm font-bold text-ink transition-colors hover:bg-subtle"
              >
                <MapPin className="h-4 w-4 text-forest" aria-hidden="true" />
                <span>{en.tracking.getDirections}</span>
              </a>
            )}

            <Button variant="accent" size="md" onClick={() => handleOrderAgain(false)}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{en.tracking.orderAgain}</span>
            </Button>
          </div>
        </section>
      )}

      {/* Full Order Summary */}
      <section className="mt-5 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3 border-b border-line pb-4">
          {order.type === "DELIVERY" ? (
            <Bike className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
          ) : (
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
          )}
          <div className="text-sm">
            <p className="font-bold text-ink">
              {order.type === "DELIVERY" ? en.tracking.deliverTo : en.tracking.pickupFrom}
            </p>
            <p className="text-ink-muted">
              {order.type === "DELIVERY"
                ? `${order.deliveryAddress ?? ""}, ${order.deliveryPostcode ?? ""}`
                : order.pickupAddress}
            </p>
          </div>
        </div>

        <ul className="divide-y divide-line py-2 text-sm">
          {order.items.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex justify-between gap-3">
                <div>
                  <p className="font-bold text-ink">
                    {item.quantity}x {item.name}
                  </p>
                  {item.selectedOptions.length > 0 && (
                    <p className="text-xs text-ink-muted">
                      {item.selectedOptions.map((o) => o.optionName).join(" · ")}
                    </p>
                  )}
                  {item.customerNote && (
                    <p className="text-xs italic text-ink-muted">“{item.customerNote}”</p>
                  )}
                </div>
                <span className="shrink-0 font-bold text-ink tabular-nums">
                  {formatEur(item.lineTotalCents)}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-1.5 border-t border-line pt-3 text-sm">
          <div className="flex justify-between text-ink-muted">
            <span>{en.cart.subtotal}</span>
            <span className="tabular-nums text-ink">{formatEur(order.subtotalCents)}</span>
          </div>
          {order.type === "DELIVERY" && (
            <div className="flex justify-between text-ink-muted">
              <span>{en.cart.deliveryFee}</span>
              <span className="tabular-nums text-ink">{formatEur(order.deliveryFeeCents)}</span>
            </div>
          )}
          <div className="flex justify-between text-base font-extrabold text-ink">
            <span>{en.cart.total}</span>
            <span className="tabular-nums">{formatEur(order.totalCents)}</span>
          </div>
          <div className="flex justify-between text-xs text-ink-muted">
            <span>
              Includes 10% VAT ({formatEur(order.vatIncludedCents)})
            </span>
            <span>Method: {order.paymentMethodHint ?? "Online"}</span>
          </div>
        </div>

        <div className="mt-5 text-center">
          <Link
            href="/menu"
            className="text-sm font-bold text-forest underline underline-offset-4"
          >
            Back to menu
          </Link>
        </div>
      </section>
    </div>
  );
}

