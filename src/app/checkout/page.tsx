import React from "react";
import type { Metadata } from "next";
import { getLiveStoreDataSafe } from "@/lib/store-status";
import { getFullMenuPayloadSafe } from "@/lib/menu-data";
import { generateAvailableSlots } from "@/lib/hours";
import { getActivePaymentProviderKey } from "@/lib/payments";
import { isMockPaymentEnvironmentAllowed } from "@/lib/payments/mock";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import { en } from "@/i18n/en";

export const metadata: Metadata = {
  title: en.checkout.title,
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ paymentError?: string }>;
}) {
  const [{ status, settings, hours, zones }, menuPayload, params] = await Promise.all([
    getLiveStoreDataSafe(),
    getFullMenuPayloadSafe(),
    searchParams,
  ]);

  const hoursInput = {
    ranges: hours,
    prepTimeMinutes: settings.prepTimeMinutes,
    deliveryExtraMinutes: settings.deliveryExtraMinutes,
    deliveryCutoffMinutes: settings.deliveryCutoffMinutes,
    pickupCutoffMinutes: settings.pickupCutoffMinutes,
    orderingEnabled: settings.orderingEnabled,
    pauseMessage: settings.pauseMessage,
  };

  const deliverySlots = settings.deliveryEnabled
    ? generateAvailableSlots(hoursInput, "DELIVERY")
    : [];
  const pickupSlots = generateAvailableSlots(hoursInput, "PICKUP");
  const mockExpressAvailable =
    getActivePaymentProviderKey() === "mock" && isMockPaymentEnvironmentAllowed();

  return (
    <CheckoutClient
      status={status}
      deliveryEnabled={settings.deliveryEnabled}
      prepTimeMinutes={settings.prepTimeMinutes}
      deliveryExtraMinutes={settings.deliveryExtraMinutes}
      zones={zones}
      menuItems={menuPayload.categories.flatMap((c) => c.items)}
      slots={{ DELIVERY: deliverySlots, PICKUP: pickupSlots }}
      mockExpressAvailable={mockExpressAvailable}
      initialPaymentError={params.paymentError ?? null}
    />
  );
}
