"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ChevronDown,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  Smartphone,
  Store,
  AlertCircle,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { en } from "@/i18n/en";
import {
  CheckoutFormSchema,
  type CheckoutFormValues,
  type PaymentMethodChoice,
} from "@/lib/checkout-schema";
import {
  computeOrderTotals,
  formatEur,
  reconcileCartWithMenu,
  resolveEffectiveFulfillment,
} from "@/lib/pricing";
import { checkMinimumOrder, findDeliveryZoneForPostcode } from "@/lib/zones";
import type { StoreStatus, TimeSlot } from "@/lib/hours";
import type { MenuItemDto } from "@/lib/menu-types";
import { useCartStore } from "@/store/cart";
import { useGuestStore } from "@/store/guest";

export interface CheckoutZoneDto {
  id: string;
  name: string;
  postcodes: string; // JSON string[]
  feeCents: number;
  minOrderCents: number;
  estimatedMinutes: number;
  isActive: boolean;
}

export interface CheckoutClientProps {
  status: StoreStatus;
  deliveryEnabled: boolean;
  prepTimeMinutes: number;
  deliveryExtraMinutes: number;
  zones: CheckoutZoneDto[];
  menuItems: MenuItemDto[];
  slots: {
    DELIVERY: TimeSlot[];
    PICKUP: TimeSlot[];
  };
  mockExpressAvailable: boolean;
  initialPaymentError?: string | null;
}

export function CheckoutClient({
  status,
  deliveryEnabled,
  prepTimeMinutes,
  deliveryExtraMinutes,
  zones,
  menuItems,
  slots,
  mockExpressAvailable,
  initialPaymentError,
}: CheckoutClientProps) {
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useCartStore.persist.onFinishHydration(onStoreChange),
    () => useCartStore.persist.hasHydrated(),
    () => false
  );
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(
    initialPaymentError ? en.checkout.paymentFailedBanner : null
  );
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  const items = useCartStore((s) => s.items);
  const cartFulfillmentType = useCartStore((s) => s.fulfillmentType);
  const setCartFulfillmentType = useCartStore((s) => s.setFulfillmentType);
  const setCartDrawerOpen = useCartStore((s) => s.setDrawerOpen);

  const savedProfile = useGuestStore((s) => s.profile);
  const saveProfile = useGuestStore((s) => s.saveProfile);
  const clearProfile = useGuestStore((s) => s.clearProfile);
  const appliedGuestRef = useRef(false);

  const initialMode = resolveEffectiveFulfillment(cartFulfillmentType, deliveryEnabled);
  const initialCanAsap =
    initialMode === "DELIVERY" ? status.canAcceptAsapDelivery : status.canAcceptAsapPickup;
  const initialSlots = initialMode === "DELIVERY" ? slots.DELIVERY : slots.PICKUP;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(CheckoutFormSchema),
    mode: "onBlur",
    defaultValues: {
      fulfillmentType: initialMode,
      timingMode: initialCanAsap ? "ASAP" : "SCHEDULED",
      scheduledForIso: initialCanAsap ? undefined : initialSlots[0]?.iso,
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      deliveryPostcode: "",
      deliveryAddress: "",
      deliveryNotes: "",
      paymentMethod: "BIZUM",
      rememberDetails: true,
      acceptTerms: undefined as unknown as true,
    },
  });

  // Prefill returning customer profile once hydrated
  useEffect(() => {
    if (!hydrated || appliedGuestRef.current) return;
    appliedGuestRef.current = true;
    const effective = resolveEffectiveFulfillment(cartFulfillmentType, deliveryEnabled);
    setValue("fulfillmentType", effective);

    const canAsap =
      effective === "DELIVERY" ? status.canAcceptAsapDelivery : status.canAcceptAsapPickup;
    const modeSlots = effective === "DELIVERY" ? slots.DELIVERY : slots.PICKUP;
    setValue("timingMode", canAsap ? "ASAP" : "SCHEDULED");
    if (!canAsap && modeSlots[0]) {
      setValue("scheduledForIso", modeSlots[0].iso);
    }

    if (savedProfile.name) setValue("customerName", savedProfile.name);
    if (savedProfile.phone) setValue("customerPhone", savedProfile.phone);
    if (savedProfile.email) setValue("customerEmail", savedProfile.email);
    if (savedProfile.postcode) setValue("deliveryPostcode", savedProfile.postcode);
    if (savedProfile.address) setValue("deliveryAddress", savedProfile.address);
    if (savedProfile.deliveryNotes) setValue("deliveryNotes", savedProfile.deliveryNotes);
    setValue("rememberDetails", savedProfile.rememberDetails);
  }, [
    hydrated,
    cartFulfillmentType,
    deliveryEnabled,
    savedProfile,
    setValue,
    status.canAcceptAsapDelivery,
    status.canAcceptAsapPickup,
    slots.DELIVERY,
    slots.PICKUP,
  ]);

  // Redirect empty bag to /menu with friendly message once hydrated
  useEffect(() => {
    if (hydrated && items.length === 0) {
      router.replace("/menu?emptyCart=1");
    }
  }, [hydrated, items.length, router]);

  const watchedValues = useWatch({ control });
  const fulfillmentType = resolveEffectiveFulfillment(
    watchedValues.fulfillmentType ?? initialMode,
    deliveryEnabled
  );
  const timingMode = watchedValues.timingMode ?? (initialCanAsap ? "ASAP" : "SCHEDULED");
  const scheduledForIso = watchedValues.scheduledForIso;
  const postcodeValue = watchedValues.deliveryPostcode ?? "";
  const paymentMethod = watchedValues.paymentMethod ?? "BIZUM";

  const activeSlots = fulfillmentType === "DELIVERY" ? slots.DELIVERY : slots.PICKUP;
  const canAsap =
    fulfillmentType === "DELIVERY" ? status.canAcceptAsapDelivery : status.canAcceptAsapPickup;
  const asapEstimateMinutes =
    prepTimeMinutes + (fulfillmentType === "DELIVERY" ? deliveryExtraMinutes : 0);

  const groupedSlots = useMemo(() => {
    const groups = new Map<string, TimeSlot[]>();
    for (const s of activeSlots) {
      const list = groups.get(s.dayLabel) ?? [];
      list.push(s);
      groups.set(s.dayLabel, list);
    }
    return Array.from(groups.entries());
  }, [activeSlots]);

  const reconciled = useMemo(() => reconcileCartWithMenu(items, menuItems), [items, menuItems]);

  const defaultZone = zones[0];
  const zoneMatch = useMemo(
    () => findDeliveryZoneForPostcode(postcodeValue, zones),
    [postcodeValue, zones]
  );

  const activeFeeCents =
    fulfillmentType === "DELIVERY"
      ? zoneMatch.zone?.feeCents ?? defaultZone?.feeCents ?? 250
      : 0;
  const activeMinOrderCents =
    fulfillmentType === "DELIVERY"
      ? zoneMatch.zone?.minOrderCents ?? defaultZone?.minOrderCents ?? 1500
      : 0;

  const totals = computeOrderTotals({
    subtotalCents: reconciled.subtotalCents,
    deliveryFeeCents: activeFeeCents,
    fulfillmentType,
    deliveryEnabled,
  });

  const minOrderCheck = checkMinimumOrder(totals.subtotalCents, activeMinOrderCents);
  const hasOutOfZoneEntered =
    fulfillmentType === "DELIVERY" &&
    postcodeValue.replace(/\s+/g, "").length >= 5 &&
    !zoneMatch.matched;

  let checkoutBlocker: string | null = null;
  if (!status.orderingEnabled) {
    checkoutBlocker = status.sublineText;
  } else if (reconciled.hasBlockingIssues) {
    checkoutBlocker = en.cart.fixIssuesCta;
  } else if (!canAsap && activeSlots.length === 0) {
    checkoutBlocker = en.checkout.noSlotsAvailable;
  } else if (fulfillmentType === "DELIVERY" && !minOrderCheck.met) {
    checkoutBlocker = en.cart.minOrderRemaining
      .replace("{amount}", formatEur(minOrderCheck.remainingCents))
      .replace("{min}", (activeMinOrderCents / 100).toFixed(0));
  } else if (hasOutOfZoneEntered) {
    checkoutBlocker = en.checkout.outOfZoneMessage.replace(
      "{postcode}",
      postcodeValue.replace(/\s+/g, "")
    );
  }

  const handleFulfillmentSwitch = (next: "DELIVERY" | "PICKUP") => {
    if (!deliveryEnabled && next === "DELIVERY") return;
    setValue("fulfillmentType", next, { shouldValidate: true });
    setCartFulfillmentType(next);
    const nextCanAsap =
      next === "DELIVERY" ? status.canAcceptAsapDelivery : status.canAcceptAsapPickup;
    const nextSlots = next === "DELIVERY" ? slots.DELIVERY : slots.PICKUP;
    if (!nextCanAsap) {
      setValue("timingMode", "SCHEDULED");
      setValue("scheduledForIso", nextSlots[0]?.iso);
    } else if (timingMode === "SCHEDULED" && nextSlots[0]) {
      setValue("scheduledForIso", nextSlots[0].iso);
    }
  };

  const handleForgetDetails = () => {
    clearProfile();
    setValue("customerName", "");
    setValue("customerPhone", "");
    setValue("customerEmail", "");
    setValue("deliveryPostcode", "");
    setValue("deliveryAddress", "");
    setValue("deliveryNotes", "");
    setValue("rememberDetails", false);
  };

  const onValidSubmit = async (values: CheckoutFormValues) => {
    if (checkoutBlocker || isSubmittingOrder) return;
    setIsSubmittingOrder(true);
    setSubmitError(null);

    saveProfile({
      name: values.customerName,
      phone: values.customerPhone,
      email: values.customerEmail,
      address: values.deliveryAddress ?? "",
      postcode: values.deliveryPostcode ?? "",
      deliveryNotes: values.deliveryNotes ?? "",
      rememberDetails: values.rememberDetails,
    });

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          fulfillmentType,
          items: items.map((item) => ({
            menuItemId: item.menuItemId,
            quantity: item.quantity,
            selectedOptionIds: item.selectedOptions.map((o) => o.optionId),
            customerNote: item.customerNote,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || "Could not create order. Please review your details.");
        setIsSubmittingOrder(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      if (data.payment?.redirectUrl) {
        router.push(data.payment.redirectUrl);
        return;
      }

      router.push(`/order/${encodeURIComponent(data.orderId)}`);
    } catch {
      setSubmitError("Network error while reaching the kitchen. Please try again.");
      setIsSubmittingOrder(false);
    }
  };

  const onInvalidSubmit = (formErrors: typeof errors) => {
    const order: Array<keyof CheckoutFormValues> = [
      "deliveryPostcode",
      "deliveryAddress",
      "scheduledForIso",
      "customerName",
      "customerPhone",
      "customerEmail",
      "acceptTerms",
    ];
    for (const field of order) {
      if (formErrors[field]) {
        setFocus(field);
        break;
      }
    }
  };

  const handleExpressClick = (method: PaymentMethodChoice) => {
    setValue("paymentMethod", method);
    void handleSubmit(onValidSubmit, onInvalidSubmit)();
  };

  if (!hydrated || items.length === 0) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-12 text-center">
        <p className="text-sm font-semibold text-ink-muted">Preparing checkout...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[720px] px-4 pt-5 pb-32 md:px-6 md:pb-16">
      {/* Top Back Link & Progress */}
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/menu"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-forest hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{en.checkout.backToMenu}</span>
        </Link>

        <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold text-ink-muted">
          {en.checkout.stepProgress}
        </span>
      </div>

      <h1 className="mt-3 font-display text-[32px] font-extrabold tracking-tight text-ink md:text-[40px]">
        {en.checkout.title}
      </h1>

      {/* Error / Blocker Alerts */}
      {submitError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-2xl border border-status-error/35 bg-status-error-bg p-4 text-sm font-semibold text-status-error"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {checkoutBlocker && (
        <div
          role="alert"
          className="mt-4 space-y-2.5 rounded-2xl border border-status-error/35 bg-status-error-bg p-4 text-sm font-semibold text-status-error"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{checkoutBlocker}</span>
          </div>
          {reconciled.hasBlockingIssues && (
            <Button
              variant="secondary"
              size="md"
              onClick={() => setCartDrawerOpen(true)}
            >
              Open bag to review items
            </Button>
          )}
        </div>
      )}

      {/* Collapsible Order Summary */}
      <div className="mt-5 overflow-hidden rounded-[20px] border border-line bg-surface shadow-[var(--shadow-card)]">
        <button
          type="button"
          aria-expanded={summaryOpen}
          onClick={() => setSummaryOpen((v) => !v)}
          className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
        >
          <div>
            <span className="font-display text-base font-bold text-ink">
              {en.checkout.orderSummaryToggle} ({reconciled.totalCount})
            </span>
            <span className="ml-2 text-xs text-ink-muted">{en.cart.vatIncluded}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-sans text-base font-extrabold text-ink tabular-nums">
              {formatEur(totals.totalCents)}
            </span>
            <ChevronDown
              className={`h-4 w-4 text-ink-muted transition-transform duration-150 ${
                summaryOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </div>
        </button>

        {summaryOpen && (
          <div className="border-t border-line px-4 py-3.5 text-sm">
            <ul className="divide-y divide-line">
              {items.map((item, idx) => {
                const rec = reconciled.lines[idx];
                return (
                  <li key={item.lineId} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex justify-between gap-2">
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
                        {formatEur(rec?.liveLineTotalCents ?? 0)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-ink-muted">
              <div className="flex justify-between">
                <span>{en.cart.subtotal}</span>
                <span className="tabular-nums text-ink">{formatEur(totals.subtotalCents)}</span>
              </div>
              {fulfillmentType === "DELIVERY" && (
                <div className="flex justify-between">
                  <span>{en.cart.deliveryFee}</span>
                  <span className="tabular-nums text-ink">{formatEur(totals.deliveryFeeCents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>10% Spanish VAT (included)</span>
                <span className="tabular-nums text-ink">{formatEur(totals.vatIncludedCents)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Express Checkout (Mock dev simulated Apple Pay / Google Pay) */}
      {mockExpressAvailable && (
        <section className="mt-6 rounded-[20px] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">
              {en.checkout.expressHeading}
            </h2>
            <Badge tone="popular">Dev simulation</Badge>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">{en.checkout.expressSub}</p>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={Boolean(checkoutBlocker) || isSubmittingOrder}
              onClick={() => handleExpressClick("APPLE_PAY")}
              className="flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#1A1410] px-2.5 text-xs font-bold text-[#FFF6E9] transition-transform active:scale-[0.97] disabled:opacity-45 sm:gap-2 sm:px-4 sm:text-sm cursor-pointer"
            >
              <svg className="h-4 w-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
              </svg>
              <span>Apple Pay (Dev)</span>
            </button>
            <button
              type="button"
              disabled={Boolean(checkoutBlocker) || isSubmittingOrder}
              onClick={() => handleExpressClick("GOOGLE_PAY")}
              className="flex min-h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-line-input bg-canvas px-2.5 text-xs font-bold text-ink transition-transform active:scale-[0.97] disabled:opacity-45 sm:gap-2 sm:px-4 sm:text-sm cursor-pointer"
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-extrabold text-on-forest">
                G
              </span>
              <span>Google Pay (Dev)</span>
            </button>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs font-semibold text-ink-muted">{en.checkout.orPayWith}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </section>
      )}

      {/* Single-Column Checkout Form */}
      <form
        noValidate
        onSubmit={handleSubmit(onValidSubmit, onInvalidSubmit)}
        className="mt-6 space-y-6"
      >
        {/* 1. Delivery or Pickup + Time Picker */}
        <section className="space-y-4 rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <h2 className="font-display text-xl font-bold text-ink">
            {en.checkout.fulfillmentHeading}
          </h2>

          {deliveryEnabled ? (
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-subtle p-1">
              <button
                type="button"
                onClick={() => handleFulfillmentSwitch("DELIVERY")}
                className={`min-h-[52px] rounded-xl px-3 text-base font-bold transition-colors cursor-pointer ${
                  fulfillmentType === "DELIVERY"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {en.cart.deliveryToggle}
              </button>
              <button
                type="button"
                onClick={() => handleFulfillmentSwitch("PICKUP")}
                className={`min-h-[52px] rounded-xl px-3 text-base font-bold transition-colors cursor-pointer ${
                  fulfillmentType === "PICKUP"
                    ? "bg-surface text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {en.cart.pickupToggle}
              </button>
            </div>
          ) : null}

          {fulfillmentType === "DELIVERY" ? (
            <div className="space-y-4">
              <div>
                <Input
                  label={en.checkout.postcodeLabel}
                  placeholder={en.checkout.postcodePlaceholder}
                  inputMode="numeric"
                  maxLength={5}
                  autoComplete="postal-code"
                  error={errors.deliveryPostcode?.message}
                  {...register("deliveryPostcode")}
                />
                {postcodeValue.replace(/\s+/g, "").length >= 5 && (
                  <div className="mt-2">
                    {zoneMatch.matched && zoneMatch.zone ? (
                      <p className="inline-flex items-center gap-1.5 rounded-xl bg-status-open-bg px-3 py-1.5 text-xs font-bold text-status-open">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {zoneMatch.zone.name} · {formatEur(zoneMatch.zone.feeCents)} delivery fee
                        </span>
                      </p>
                    ) : (
                      <p className="inline-flex items-start gap-1.5 rounded-xl bg-status-error-bg px-3 py-2 text-xs font-semibold text-status-error">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {en.checkout.outOfZoneMessage.replace(
                            "{postcode}",
                            postcodeValue.replace(/\s+/g, "")
                          )}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>

              <Input
                label={en.checkout.addressLabel}
                placeholder={en.checkout.addressPlaceholder}
                autoComplete="street-address"
                error={errors.deliveryAddress?.message}
                {...register("deliveryAddress")}
              />

              <Input
                label={en.checkout.deliveryNotesLabel}
                placeholder={en.checkout.deliveryNotesPlaceholder}
                maxLength={200}
                error={errors.deliveryNotes?.message}
                {...register("deliveryNotes")}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-line bg-canvas p-4 text-sm">
              <div className="flex items-start gap-3">
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-forest" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-bold text-ink">{en.cart.pickupFixedBanner}</p>
                  <p className="text-ink-muted">{en.brand.addressLine}</p>
                  <p className="text-xs font-semibold text-forest">{en.checkout.pickupNote}</p>
                  <a
                    href={en.brand.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 pt-1 text-xs font-bold text-forest underline underline-offset-4"
                  >
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{en.cart.getDirections}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Timing Picker */}
          <div className="space-y-3 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-ink">
                {en.checkout.timingHeading}
              </h3>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-muted">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Palma time</span>
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={!canAsap}
                onClick={() => {
                  setValue("timingMode", "ASAP");
                  setValue("scheduledForIso", undefined);
                }}
                className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${
                  timingMode === "ASAP" && canAsap
                    ? "border-forest bg-forest/8"
                    : "border-line bg-canvas hover:bg-subtle"
                }`}
              >
                <span className="text-sm font-bold text-ink">
                  {en.checkout.asapLabel.replace("{minutes}", String(asapEstimateMinutes))}
                </span>
                {!canAsap && (
                  <span className="text-xs font-semibold text-status-closed">
                    {status.nextOpeningLabel ?? status.sublineText}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={activeSlots.length === 0}
                onClick={() => {
                  setValue("timingMode", "SCHEDULED");
                  if (!scheduledForIso && activeSlots[0]) {
                    setValue("scheduledForIso", activeSlots[0].iso);
                  }
                }}
                className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-4 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  timingMode === "SCHEDULED"
                    ? "border-forest bg-forest/8"
                    : "border-line bg-canvas hover:bg-subtle"
                }`}
              >
                <span className="text-sm font-bold text-ink">{en.checkout.scheduleLabel}</span>
                <span className="text-xs text-ink-muted">
                  {activeSlots.length > 0
                    ? `${activeSlots[0].dayLabel} from ${activeSlots[0].label}`
                    : "Unavailable"}
                </span>
              </button>
            </div>

            {timingMode === "SCHEDULED" && groupedSlots.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-line bg-canvas p-3.5">
                {groupedSlots.map(([dayLabel, daySlots]) => (
                  <div key={dayLabel} className="space-y-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-ink-muted">
                      {dayLabel}
                    </p>
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {daySlots.map((slot) => {
                        const selected = scheduledForIso === slot.iso;
                        return (
                          <button
                            key={slot.iso}
                            type="button"
                            onClick={() =>
                              setValue("scheduledForIso", slot.iso, { shouldValidate: true })
                            }
                            className={`min-h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors cursor-pointer ${
                              selected
                                ? "border-forest bg-forest text-on-forest"
                                : "border-line bg-surface text-ink hover:bg-subtle"
                            }`}
                          >
                            {slot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                {errors.scheduledForIso && (
                  <p role="alert" className="text-xs font-bold text-status-error">
                    {errors.scheduledForIso.message}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 2. Customer Details */}
        <section className="space-y-4 rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">
              {en.checkout.customerHeading}
            </h2>
            {(savedProfile.name || savedProfile.phone || savedProfile.email) && (
              <button
                type="button"
                onClick={handleForgetDetails}
                className="inline-flex min-h-10 items-center gap-1 text-xs font-bold text-ink-muted underline underline-offset-4 hover:text-status-error cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{en.checkout.clearSaved}</span>
              </button>
            )}
          </div>

          <Input
            label={en.checkout.nameLabel}
            placeholder={en.checkout.namePlaceholder}
            autoComplete="name"
            error={errors.customerName?.message}
            {...register("customerName")}
          />

          <Input
            label={en.checkout.phoneLabel}
            type="tel"
            inputMode="tel"
            placeholder={en.checkout.phonePlaceholder}
            autoComplete="tel"
            error={errors.customerPhone?.message}
            {...register("customerPhone")}
          />

          <Input
            label={en.checkout.emailLabel}
            type="email"
            inputMode="email"
            placeholder={en.checkout.emailPlaceholder}
            autoComplete="email"
            error={errors.customerEmail?.message}
            {...register("customerEmail")}
          />

          <label className="flex min-h-11 items-start gap-3 pt-1 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-[#0F3D2E]"
              {...register("rememberDetails")}
            />
            <span className="text-sm text-ink-muted">{en.checkout.rememberDevice}</span>
          </label>
        </section>

        {/* 3. Payment Method */}
        <section className="space-y-4 rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-ink">
              {en.checkout.paymentHeading}
            </h2>
            <span className="text-xs font-semibold text-ink-muted">
              {en.checkout.noCashNotice}
            </span>
          </div>

          <div role="radiogroup" aria-label={en.checkout.paymentHeading} className="space-y-2.5">
            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === "BIZUM"}
              onClick={() => setValue("paymentMethod", "BIZUM")}
              className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                paymentMethod === "BIZUM"
                  ? "border-forest bg-forest/8"
                  : "border-line bg-canvas hover:bg-subtle"
              }`}
            >
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-forest" aria-hidden="true" />
                <div>
                  <span className="block text-base font-bold text-ink">
                    {en.checkout.bizumLabel}
                  </span>
                  <span className="block text-xs text-ink-muted">{en.checkout.bizumDesc}</span>
                </div>
              </div>
              <Badge tone="popular">Popular</Badge>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={paymentMethod === "CARD"}
              onClick={() => setValue("paymentMethod", "CARD")}
              className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                paymentMethod === "CARD"
                  ? "border-forest bg-forest/8"
                  : "border-line bg-canvas hover:bg-subtle"
              }`}
            >
              <div className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-forest" aria-hidden="true" />
                <div>
                  <span className="block text-base font-bold text-ink">
                    {en.checkout.cardLabel}
                  </span>
                  <span className="block text-xs text-ink-muted">{en.checkout.cardDesc}</span>
                </div>
              </div>
            </button>
          </div>

          {/* Trust Bar */}
          <div className="space-y-2 rounded-2xl border border-line bg-canvas p-3.5 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-2 font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-status-open" aria-hidden="true" />
              <span>Secure payment</span>
              <span>·</span>
              <span>Prices include 10% VAT</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["Visa", "Mastercard", "Bizum", "Apple Pay", "Google Pay"].map((logo) => (
                <span
                  key={logo}
                  className="rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-bold text-ink"
                >
                  {logo}
                </span>
              ))}
            </div>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-forest" aria-hidden="true" />
              <span>Need help?</span>
              <a href={en.brand.phoneHref} className="font-bold text-ink underline underline-offset-4">
                {en.brand.phoneDisplay}
              </a>
            </p>
          </div>

          {/* Terms & Privacy Checkbox */}
          <div>
            <label className="flex min-h-11 items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-1 h-5 w-5 shrink-0 accent-[#0F3D2E]"
                aria-invalid={Boolean(errors.acceptTerms)}
                {...register("acceptTerms")}
              />
              <span className="text-sm text-ink">
                {en.checkout.acceptTermsPrefix}{" "}
                <Link href="/legal/terms" className="font-bold text-forest underline">
                  {en.checkout.termsLinkLabel}
                </Link>{" "}
                and{" "}
                <Link href="/legal/privacy" className="font-bold text-forest underline">
                  {en.checkout.privacyLinkLabel}
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms && (
              <p role="alert" className="mt-1 text-xs font-bold text-status-error">
                {errors.acceptTerms.message}
              </p>
            )}
          </div>
        </section>

        {/* Desktop Submit Bar */}
        <div className="hidden md:block">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={Boolean(checkoutBlocker) || isSubmittingOrder}
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              {isSubmittingOrder
                ? en.checkout.submittingCta
                : en.checkout.payCta.replace("{amount}", formatEur(totals.totalCents))}
            </span>
          </Button>
        </div>

        {/* Mobile Sticky Submit Bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-elevated/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={Boolean(checkoutBlocker) || isSubmittingOrder}
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">
              {isSubmittingOrder
                ? en.checkout.submittingCta
                : en.checkout.payCta.replace("{amount}", formatEur(totals.totalCents))}
            </span>
          </Button>
        </div>
      </form>
    </div>
  );
}

