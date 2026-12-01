"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  ArrowRight,
  MapPin,
  Store,
  AlertTriangle,
  Pencil,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button, LinkButton } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { en } from "@/i18n/en";
import {
  computeOrderTotals,
  formatEur,
  reconcileCartWithMenu,
  resolveEffectiveFulfillment,
} from "@/lib/pricing";
import { checkMinimumOrder } from "@/lib/zones";
import { useCartStore, getCartTotals } from "@/store/cart";
import type { StoreStatus } from "@/lib/hours";
import type { MenuItemDto, MenuPayloadDto } from "@/lib/menu-types";

export function CartDrawer({
  status,
  deliveryEnabled,
  defaultFeeCents = 250,
  defaultMinOrderCents = 1500,
}: {
  status: StoreStatus;
  deliveryEnabled: boolean;
  defaultFeeCents?: number;
  defaultMinOrderCents?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isOpen = useCartStore((s) => s.isDrawerOpen);
  const setOpen = useCartStore((s) => s.setDrawerOpen);
  const items = useCartStore((s) => s.items);
  const fulfillmentType = useCartStore((s) => s.fulfillmentType);
  const setFulfillmentType = useCartStore((s) => s.setFulfillmentType);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const setEditingLineId = useCartStore((s) => s.setEditingLineId);
  const acceptUpdatedLinePrice = useCartStore((s) => s.acceptUpdatedLinePrice);

  const [liveMenuItems, setLiveMenuItems] = useState<MenuItemDto[] | null>(null);

  // Reconcile stored cart items against fresh menu data whenever cart opens or has items
  useEffect(() => {
    if (items.length === 0) return;
    if (!isOpen && liveMenuItems !== null) return;

    let cancelled = false;
    fetch("/api/menu", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: MenuPayloadDto | null) => {
        if (cancelled || !payload) return;
        setLiveMenuItems(payload.categories.flatMap((c) => c.items));
      })
      .catch(() => {
        // Non-blocking in case offline; checkout API still verifies authoritatively
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, items.length, liveMenuItems]);

  const effectiveMode = resolveEffectiveFulfillment(fulfillmentType, deliveryEnabled);

  const reconciled = useMemo(() => {
    if (!liveMenuItems) {
      const { count, subtotalCents } = getCartTotals(items);
      return {
        lines: [],
        subtotalCents,
        totalCount: count,
        hasBlockingIssues: false,
      };
    }
    return reconcileCartWithMenu(items, liveMenuItems);
  }, [items, liveMenuItems]);

  const reconciledByLineId = useMemo(
    () => new Map(reconciled.lines.map((r) => [r.lineId, r])),
    [reconciled.lines]
  );

  const count = reconciled.totalCount;
  const totals = computeOrderTotals({
    subtotalCents: reconciled.subtotalCents,
    deliveryFeeCents: defaultFeeCents,
    fulfillmentType: effectiveMode,
    deliveryEnabled,
  });

  const minCheck = checkMinimumOrder(totals.subtotalCents, defaultMinOrderCents);
  const blockedByMinimum = effectiveMode === "DELIVERY" && !minCheck.met;
  const blockedByIssues = reconciled.hasBlockingIssues;

  const handleEditLine = (lineId: string) => {
    setOpen(false);
    if (pathname === "/menu") {
      setEditingLineId(lineId);
    } else {
      router.push(`/menu?editLine=${encodeURIComponent(lineId)}`);
    }
  };

  return (
    <BottomSheet
      open={isOpen}
      onClose={() => setOpen(false)}
      variant="drawer"
      title={`${en.cart.title}${count > 0 ? ` (${count})` : ""}`}
      footer={
        count > 0 ? (
          <div className="space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>{en.cart.subtotal}</span>
                <span className="tabular-nums font-medium text-ink">
                  {formatEur(totals.subtotalCents)}
                </span>
              </div>

              {effectiveMode === "DELIVERY" && (
                <div className="flex justify-between text-ink-muted">
                  <span>{en.cart.deliveryFee}</span>
                  <span className="tabular-nums font-medium text-ink">
                    {formatEur(totals.deliveryFeeCents)}
                  </span>
                </div>
              )}

              <div className="flex justify-between border-t border-line pt-1.5 text-base font-bold text-ink">
                <span>
                  {en.cart.total}{" "}
                  <span className="text-xs font-normal text-ink-muted">
                    ({en.cart.vatIncluded})
                  </span>
                </span>
                <span className="tabular-nums">{formatEur(totals.totalCents)}</span>
              </div>
            </div>

            {!status.orderingEnabled ? (
              <p className="rounded-xl bg-status-error-bg px-3 py-2 text-center text-sm font-semibold text-status-error">
                {en.cart.pausedNotice}
              </p>
            ) : blockedByIssues ? (
              <button
                type="button"
                disabled
                className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-status-error/30 bg-status-error-bg px-6 text-sm font-bold text-status-error cursor-not-allowed"
              >
                {en.cart.fixIssuesCta}
              </button>
            ) : blockedByMinimum ? (
              <button
                type="button"
                disabled
                className="flex min-h-[54px] w-full items-center justify-center rounded-full border border-line bg-subtle px-6 text-base font-bold text-ink-muted cursor-not-allowed"
              >
                Add {formatEur(minCheck.remainingCents)} more for delivery
              </button>
            ) : (
              <LinkButton
                href="/checkout"
                variant="primary"
                size="lg"
                fullWidth
                onClick={() => setOpen(false)}
              >
                <span>{en.cart.checkoutCta}</span>
                <span className="tabular-nums">· {formatEur(totals.totalCents)}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </LinkButton>
            )}
          </div>
        ) : null
      }
    >
      {count === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-subtle text-forest">
            <ShoppingBag className="h-7 w-7" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl font-bold text-ink">{en.cart.emptyTitle}</h3>
          <p className="mt-1.5 max-w-xs text-sm text-ink-muted">{en.cart.emptyBody}</p>
          <LinkButton
            href="/menu"
            variant="primary"
            className="mt-6"
            onClick={() => setOpen(false)}
          >
            {en.cart.browseMenu}
          </LinkButton>
        </div>
      ) : (
        <div className="space-y-4">
          {deliveryEnabled ? (
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-subtle p-1">
              <button
                type="button"
                onClick={() => setFulfillmentType("DELIVERY")}
                className={`min-h-11 rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
                  effectiveMode === "DELIVERY"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {en.cart.deliveryToggle}
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType("PICKUP")}
                className={`min-h-11 rounded-xl px-3 text-sm font-bold transition-colors cursor-pointer ${
                  effectiveMode === "PICKUP"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {en.cart.pickupToggle}
              </button>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-sm">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <div>
                <p className="font-bold text-ink">{en.cart.pickupFixedBanner}</p>
                <p className="text-xs text-ink-muted">{en.brand.shortAddress}</p>
                <a
                  href={en.brand.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-forest underline underline-offset-4"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{en.cart.getDirections}</span>
                </a>
              </div>
            </div>
          )}

          {deliveryEnabled && effectiveMode === "DELIVERY" && (
            <div className="rounded-2xl border border-line bg-surface p-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className={minCheck.met ? "text-status-open" : "text-ink"}>
                  {minCheck.met
                    ? en.cart.minOrderMet
                    : en.cart.minOrderRemaining
                        .replace("{amount}", formatEur(minCheck.remainingCents))
                        .replace("{min}", (defaultMinOrderCents / 100).toFixed(0))}
                </span>
                <span className="tabular-nums text-ink-muted">{minCheck.progressPct}%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    minCheck.met ? "bg-status-open" : "bg-palm"
                  }`}
                  style={{ width: `${minCheck.progressPct}%` }}
                />
              </div>
            </div>
          )}

          {deliveryEnabled && effectiveMode === "PICKUP" && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-line bg-surface p-3 text-sm">
              <Store className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-bold text-ink">{en.cart.pickupFixedBanner}</p>
                <p className="text-xs text-ink-muted">{en.brand.shortAddress}</p>
              </div>
              <a
                href={en.brand.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 text-xs font-bold text-forest underline underline-offset-4"
              >
                {en.cart.getDirections}
              </a>
            </div>
          )}

          {!status.isOpenNow && status.orderingEnabled && (
            <div className="rounded-2xl border border-status-closed/30 bg-status-closed-bg px-3.5 py-2.5 text-xs font-medium text-status-closed">
              {en.cart.closedNotice.replace("{next}", status.nextOpeningLabel ?? "11:00")}
            </div>
          )}

          <ul className="divide-y divide-line">
            {items.map((item) => {
              const rec = reconciledByLineId.get(item.lineId);
              const unitCents = rec ? rec.liveUnitCents : getCartTotals([item]).subtotalCents / item.quantity;
              const lineCents = unitCents * item.quantity;
              const issue = rec?.issue ?? "NONE";
              const isEditable = issue !== "REMOVED" && issue !== "SOLD_OUT";

              return (
                <li key={item.lineId} className="py-3.5 first:pt-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditable ? (
                        <button
                          type="button"
                          onClick={() => handleEditLine(item.lineId)}
                          className="group inline-flex items-center gap-1.5 text-left cursor-pointer"
                        >
                          <span className="font-display text-base font-bold text-ink group-hover:underline">
                            {item.name}
                          </span>
                          <Pencil className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        </button>
                      ) : (
                        <p className="font-display text-base font-bold text-ink-muted line-through">
                          {item.name}
                        </p>
                      )}

                      {item.selectedOptions.length > 0 && (
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {item.selectedOptions.map((o) => o.optionName).join(" · ")}
                        </p>
                      )}
                      {item.customerNote && (
                        <p className="mt-1 text-xs italic text-ink-muted">“{item.customerNote}”</p>
                      )}

                      {issue === "REMOVED" && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-status-error">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{en.cart.unavailableTag}</span>
                        </div>
                      )}
                      {issue === "SOLD_OUT" && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-status-error">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{en.cart.soldOutTag}</span>
                        </div>
                      )}
                      {issue === "PRICE_UPDATED" && rec && (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <Badge tone="popular">
                            {en.cart.priceUpdatedTag}: {formatEur(rec.storedUnitCents)} →{" "}
                            {formatEur(rec.liveUnitCents)}
                          </Badge>
                          <button
                            type="button"
                            onClick={() =>
                              acceptUpdatedLinePrice(
                                item.lineId,
                                rec.liveBasePriceCents,
                                rec.liveOptions
                              )
                            }
                            className="text-xs font-bold text-forest underline underline-offset-4 cursor-pointer"
                          >
                            {en.cart.acceptNewPrice}
                          </button>
                        </div>
                      )}
                    </div>

                    <span className="tabular-nums text-sm font-bold text-ink">
                      {formatEur(lineCents)}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-0.5">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                        className="flex h-12 w-12 items-center justify-center rounded-full text-ink hover:bg-subtle cursor-pointer"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold tabular-nums text-ink">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={!isEditable}
                        aria-label={`Increase quantity of ${item.name}`}
                        onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                        className="flex h-12 w-12 items-center justify-center rounded-full text-ink hover:bg-subtle disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <Button
                      variant="ghost"
                      className="!min-h-12 !px-3 text-xs font-semibold text-ink-muted hover:text-status-error"
                      onClick={() => removeItem(item.lineId)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="pt-1 text-center">
            <Link
              href="/menu"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-forest underline underline-offset-4"
            >
              {en.cart.addMoreDishes}
            </Link>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
