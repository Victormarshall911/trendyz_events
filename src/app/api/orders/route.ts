import { NextResponse } from "next/server";
import { prisma, resolveDatabaseConnection } from "@/lib/db";
import { getLiveStoreData } from "@/lib/store-status";
import { getFullMenuPayload } from "@/lib/menu-data";
import { generateAvailableSlots } from "@/lib/hours";
import { findDeliveryZoneForPostcode, checkMinimumOrder } from "@/lib/zones";
import { CreateOrderPayloadSchema, normalizePhone } from "@/lib/checkout-schema";
import { checkRateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";
import {
  computeOrderExpiryDate,
  computeOrderTotals,
  expireStaleOrders,
  formatNextOrderNumber,
  priceAndValidateItemsServerSide,
} from "@/lib/orders";
import { getPaymentProvider } from "@/lib/payments";
import { isMockPaymentEnvironmentAllowed } from "@/lib/payments/mock";

export async function POST(request: Request) {
  try {
    const ip = getClientIpFromHeaders(request.headers);
    const rate = checkRateLimit({
      key: `orders:${ip}`,
      limit: 20,
      windowMs: 10 * 60_000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          code: "RATE_LIMITED",
          error: `Too many order attempts. Please try again in ${rate.retryAfterSeconds}s or call +34 631 611 759.`,
        },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = CreateOrderPayloadSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        {
          code: "VALIDATION_ERROR",
          error: firstIssue?.message || "Please check your checkout details.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (!resolveDatabaseConnection().url) {
      return NextResponse.json(
        {
          code: "DATABASE_UNCONFIGURED",
          error:
            "Online checkout is not connected to a live database on this preview yet. Call +34 631 611 759 to place your order.",
        },
        { status: 503 }
      );
    }

    const now = new Date();
    await expireStaleOrders(now);

    const [{ status, settings, hours, zones }, menuPayload] = await Promise.all([
      getLiveStoreData(),
      getFullMenuPayload(),
    ]);

    if (!settings.orderingEnabled) {
      return NextResponse.json(
        {
          code: "ORDERING_PAUSED",
          error:
            settings.pauseMessage?.trim() ||
            "Online ordering is temporarily paused. Please call +34 631 611 759.",
        },
        { status: 409 }
      );
    }

    if (input.fulfillmentType === "DELIVERY" && !settings.deliveryEnabled) {
      return NextResponse.json(
        {
          code: "DELIVERY_DISABLED",
          error: "Delivery is currently turned off. Please switch to restaurant pickup.",
        },
        { status: 400 }
      );
    }

    // Validate time slot against Europe/Madrid store hours & cutoffs
    let scheduledFor: Date | null = null;
    if (input.timingMode === "ASAP") {
      const canAsap =
        input.fulfillmentType === "DELIVERY"
          ? status.canAcceptAsapDelivery
          : status.canAcceptAsapPickup;
      if (!canAsap) {
        return NextResponse.json(
          {
            code: "ASAP_UNAVAILABLE",
            error: `ASAP orders are not available right now (${status.sublineText}). Please pick a scheduled time slot.`,
          },
          { status: 409 }
        );
      }
    } else {
      const availableSlots = generateAvailableSlots(
        {
          now,
          ranges: hours,
          prepTimeMinutes: settings.prepTimeMinutes,
          deliveryExtraMinutes: settings.deliveryExtraMinutes,
          deliveryCutoffMinutes: settings.deliveryCutoffMinutes,
          pickupCutoffMinutes: settings.pickupCutoffMinutes,
          orderingEnabled: settings.orderingEnabled,
        },
        input.fulfillmentType
      );
      const matchedSlot = availableSlots.find((s) => s.iso === input.scheduledForIso);
      if (!matchedSlot) {
        return NextResponse.json(
          {
            code: "INVALID_SLOT",
            error: "That time slot is no longer available. Please pick an updated time.",
          },
          { status: 409 }
        );
      }
      scheduledFor = new Date(matchedSlot.iso);
    }

    // Price & validate items server-side
    const menuItems = menuPayload.categories.flatMap((c) => c.items);
    const priced = priceAndValidateItemsServerSide(input.items, menuItems);
    if (!priced.ok) {
      return NextResponse.json(
        { code: priced.code, error: priced.message },
        { status: priced.status }
      );
    }

    // Delivery zone & minimum order checks
    let deliveryZoneId: string | null = null;
    let deliveryFeeCents = 0;

    if (input.fulfillmentType === "DELIVERY") {
      const zoneResult = findDeliveryZoneForPostcode(input.deliveryPostcode ?? "", zones);
      if (!zoneResult.matched || !zoneResult.zone) {
        return NextResponse.json(
          {
            code: "OUT_OF_ZONE",
            error: `Sorry, we don't deliver to postcode ${zoneResult.normalizedPostcode || "that area"} online yet. Call ${settings.phone} or choose pickup.`,
          },
          { status: 400 }
        );
      }

      const minCheck = checkMinimumOrder(priced.subtotalCents, zoneResult.zone.minOrderCents);
      if (!minCheck.met) {
        return NextResponse.json(
          {
            code: "BELOW_MIN_ORDER",
            error: `Delivery minimum for ${zoneResult.zone.name} is €${(
              zoneResult.zone.minOrderCents / 100
            ).toFixed(2)}.`,
          },
          { status: 400 }
        );
      }

      deliveryZoneId = zoneResult.zone.id;
      deliveryFeeCents = zoneResult.zone.feeCents;
    }

    const totals = computeOrderTotals({
      subtotalCents: priced.subtotalCents,
      deliveryFeeCents,
      fulfillmentType: input.fulfillmentType,
      deliveryEnabled: settings.deliveryEnabled,
    });

    const provider = getPaymentProvider();
    if (provider.key === "MOCK" && !isMockPaymentEnvironmentAllowed()) {
      return NextResponse.json(
        {
          code: "PAYMENT_PROVIDER_UNCONFIGURED",
          error:
            "Online payments are not activated on this production site yet. Please call +34 631 611 759 to place your order.",
        },
        { status: 503 }
      );
    }

    const expiresAt = computeOrderExpiryDate(now);

    // Create order with retry on sequential orderNumber uniqueness race
    let createdOrder = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const latest = await prisma.order.findFirst({
        orderBy: { createdAt: "desc" },
        select: { orderNumber: true },
      });
      const nextNum = formatNextOrderNumber(latest?.orderNumber ?? null);

      try {
        createdOrder = await prisma.order.create({
          data: {
            orderNumber: nextNum,
            status: "PENDING_PAYMENT",
            type: input.fulfillmentType,
            customerName: input.customerName.trim(),
            customerPhone: normalizePhone(input.customerPhone),
            customerEmail: input.customerEmail.trim().toLowerCase(),
            deliveryAddress:
              input.fulfillmentType === "DELIVERY" ? input.deliveryAddress?.trim() : null,
            deliveryPostcode:
              input.fulfillmentType === "DELIVERY"
                ? (input.deliveryPostcode ?? "").replace(/\s+/g, "")
                : null,
            deliveryNotes:
              input.fulfillmentType === "DELIVERY" ? input.deliveryNotes?.trim() || null : null,
            deliveryZoneId,
            scheduledFor,
            subtotalCents: totals.subtotalCents,
            deliveryFeeCents: totals.deliveryFeeCents,
            vatIncludedCents: totals.vatIncludedCents,
            totalCents: totals.totalCents,
            paymentStatus: "PENDING",
            paymentProvider: provider.key,
            paymentMethodHint: input.paymentMethod,
            expiresAt,
            items: {
              create: priced.lines.map((line) => ({
                menuItemId: line.menuItemId,
                nameSnapshot: line.nameSnapshot,
                unitPriceCentsSnapshot: line.unitPriceCentsSnapshot,
                quantity: line.quantity,
                selectedOptionsSnapshot: JSON.stringify(line.selectedOptions),
                customerNote: line.customerNote ?? null,
                lineTotalCents: line.lineTotalCents,
              })),
            },
          },
        });
        break;
      } catch (err: unknown) {
        const prismaErr = err as { code?: string };
        if (prismaErr?.code === "P2002" && attempt < 4) continue;
        throw err;
      }
    }

    if (!createdOrder) {
      throw new Error("Could not allocate order number");
    }

    const payment = await provider.createPayment({
      id: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      totalCents: createdOrder.totalCents,
      customerEmail: createdOrder.customerEmail,
      paymentMethodHint: createdOrder.paymentMethodHint,
    });

    await prisma.order.update({
      where: { id: createdOrder.id },
      data: { paymentRef: payment.providerRef },
    });

    return NextResponse.json(
      {
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        totalCents: createdOrder.totalCents,
        payment,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Order creation error:", err);
    return NextResponse.json(
      { code: "SERVER_ERROR", error: "Something went wrong placing your order. Please try again." },
      { status: 500 }
    );
  }
}

