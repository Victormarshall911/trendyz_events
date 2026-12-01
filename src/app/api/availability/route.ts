import { NextResponse } from "next/server";
import { getLiveStoreDataSafe } from "@/lib/store-status";
import { generateAvailableSlots } from "@/lib/hours";
import { parseJsonStringArray } from "@/lib/allergens";
import { getActivePaymentProviderKey } from "@/lib/payments";
import { isMockPaymentEnvironmentAllowed } from "@/lib/payments/mock";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { status, settings, hours, zones } = await getLiveStoreDataSafe();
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

    return NextResponse.json(
      {
        status,
        deliveryEnabled: settings.deliveryEnabled,
        orderingEnabled: settings.orderingEnabled,
        prepTimeMinutes: settings.prepTimeMinutes,
        deliveryExtraMinutes: settings.deliveryExtraMinutes,
        deliveryCutoffMinutes: settings.deliveryCutoffMinutes,
        pickupCutoffMinutes: settings.pickupCutoffMinutes,
        paymentProvider: getActivePaymentProviderKey(),
        mockExpressAvailable:
          getActivePaymentProviderKey() === "mock" && isMockPaymentEnvironmentAllowed(),
        zones: zones.map((z) => ({
          id: z.id,
          name: z.name,
          postcodes: parseJsonStringArray(z.postcodes),
          feeCents: z.feeCents,
          minOrderCents: z.minOrderCents,
          estimatedMinutes: z.estimatedMinutes,
        })),
        slots: {
          DELIVERY: deliverySlots,
          PICKUP: pickupSlots,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("Failed to evaluate availability:", err);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}

