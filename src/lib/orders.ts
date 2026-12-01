import { prisma } from "@/lib/db";
import { RESTAURANT_TIMEZONE } from "@/lib/hours";
import { parseJsonStringArray } from "@/lib/allergens";
import {
  computeItemUnitCents,
  computeLineTotalCents,
  computeOrderTotals,
  validateOptionSelections,
} from "@/lib/pricing";
import type { MenuItemDto } from "@/lib/menu-types";
import type { OrderItemInputSchema } from "@/lib/checkout-schema";
import type { z } from "zod";

export const ORDER_EXPIRY_MINUTES = 30;

export function formatNextOrderNumber(latestOrderNumber: string | null): string {
  if (!latestOrderNumber) return "TRZ-1001";
  const match = /^TRZ-(\d+)$/.exec(latestOrderNumber.trim());
  if (!match) return "TRZ-1001";
  const next = Number(match[1]) + 1;
  return `TRZ-${Math.max(1001, next)}`;
}

export function computeOrderExpiryDate(createdAt: Date = new Date()): Date {
  return new Date(createdAt.getTime() + ORDER_EXPIRY_MINUTES * 60_000);
}

export function formatMadridTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: RESTAURANT_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatMadridDateTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: RESTAURANT_TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function estimateOrderReadyLabel(params: {
  type: string;
  scheduledFor: Date | null;
  paidAt: Date | null;
  createdAt: Date;
  prepTimeMinutes: number;
  deliveryExtraMinutes: number;
}): { label: string; isScheduled: boolean } {
  if (params.scheduledFor) {
    return {
      label: formatMadridDateTime(params.scheduledFor),
      isScheduled: true,
    };
  }
  const base = params.paidAt ?? params.createdAt;
  const totalMin =
    params.prepTimeMinutes + (params.type === "DELIVERY" ? params.deliveryExtraMinutes : 0);
  const eta = new Date(base.getTime() + totalMin * 60_000);
  return {
    label: `Today around ${formatMadridTime(eta)}`,
    isScheduled: false,
  };
}

/** Lazy-expire any PENDING_PAYMENT orders whose 30-min payment window elapsed. */
export async function expireStaleOrders(now: Date = new Date()): Promise<number> {
  const res = await prisma.order.updateMany({
    where: {
      paymentStatus: "PENDING",
      status: "PENDING_PAYMENT",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
      paymentStatus: "EXPIRED",
    },
  });
  return res.count;
}

export interface ServerPricedLine {
  menuItemId: string;
  slug: string;
  nameSnapshot: string;
  imageUrl: string | null;
  unitPriceCentsSnapshot: number;
  basePriceCents: number;
  quantity: number;
  selectedOptions: Array<{
    groupId: string;
    groupName: string;
    optionId: string;
    optionName: string;
    priceDeltaCents: number;
  }>;
  customerNote?: string;
  lineTotalCents: number;
}

export type ServerOrderValidationResult =
  | { ok: true; lines: ServerPricedLine[]; subtotalCents: number }
  | { ok: false; code: string; message: string; status: number };

/** Authoritatively validate requested items & recompute all line prices from DB menu data. */
export function priceAndValidateItemsServerSide(
  requestedItems: z.infer<typeof OrderItemInputSchema>[],
  menuItems: MenuItemDto[]
): ServerOrderValidationResult {
  const byId = new Map(menuItems.map((m) => [m.id, m]));
  const lines: ServerPricedLine[] = [];
  let subtotalCents = 0;

  for (const reqItem of requestedItems) {
    const dbItem = byId.get(reqItem.menuItemId);
    if (!dbItem || !dbItem.isAvailable) {
      return {
        ok: false,
        code: "ITEM_UNAVAILABLE",
        message: dbItem
          ? `"${dbItem.name}" is sold out today. Please remove it from your bag to continue.`
          : "One of the items in your bag is no longer available.",
        status: 409,
      };
    }

    // Group selected option IDs by their option group on this menu item
    const optionMap = new Map<
      string,
      { groupId: string; groupName: string; optionId: string; optionName: string; priceDeltaCents: number }
    >();
    const selectedByGroup: Record<string, string[]> = {};

    for (const group of dbItem.optionGroups) {
      selectedByGroup[group.id] = [];
      for (const opt of group.options) {
        if (opt.isAvailable) {
          optionMap.set(opt.id, {
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDeltaCents: opt.priceDeltaCents,
          });
        }
      }
    }

    const chosenOptions: ServerPricedLine["selectedOptions"] = [];
    for (const optId of reqItem.selectedOptionIds) {
      const found = optionMap.get(optId);
      if (!found) {
        return {
          ok: false,
          code: "INVALID_OPTIONS",
          message: `One of the selected options for "${dbItem.name}" is unavailable.`,
          status: 409,
        };
      }
      if (!selectedByGroup[found.groupId].includes(optId)) {
        selectedByGroup[found.groupId].push(optId);
        chosenOptions.push(found);
      }
    }

    const optionErrors = validateOptionSelections(dbItem.optionGroups, selectedByGroup);
    if (optionErrors.length > 0) {
      return {
        ok: false,
        code: "INVALID_OPTIONS",
        message: `${dbItem.name}: ${optionErrors[0].message}`,
        status: 400,
      };
    }

    const unitPriceCentsSnapshot = computeItemUnitCents(
      dbItem.priceCents,
      chosenOptions.map((o) => o.priceDeltaCents)
    );
    const lineTotalCents = computeLineTotalCents(unitPriceCentsSnapshot, reqItem.quantity);
    subtotalCents += lineTotalCents;

    lines.push({
      menuItemId: dbItem.id,
      slug: dbItem.slug,
      nameSnapshot: dbItem.name,
      imageUrl: dbItem.imageUrl,
      unitPriceCentsSnapshot,
      basePriceCents: dbItem.priceCents,
      quantity: reqItem.quantity,
      selectedOptions: chosenOptions,
      customerNote: reqItem.customerNote?.trim() || undefined,
      lineTotalCents,
    });
  }

  return { ok: true, lines, subtotalCents };
}

/** Atomic, idempotent payment webhook state transition. Never marks expired orders PAID. */
export async function applyPaymentWebhookOutcome(params: {
  orderId: string;
  outcome: "PAID" | "FAILED" | "CANCELLED";
  provider: string;
  providerRef: string;
  eventId: string;
}): Promise<{ ok: boolean; alreadyProcessed: boolean; paymentStatus: string }> {
  const now = new Date();
  await expireStaleOrders(now);

  const existing = await prisma.order.findUnique({ where: { id: params.orderId } });
  if (!existing) {
    return { ok: false, alreadyProcessed: false, paymentStatus: "NOT_FOUND" };
  }

  // Idempotent replay check
  if (
    existing.paymentEventId === params.eventId ||
    existing.paymentStatus === "PAID" ||
    existing.paymentStatus === "REFUNDED"
  ) {
    return { ok: true, alreadyProcessed: true, paymentStatus: existing.paymentStatus };
  }

  if (existing.paymentStatus === "EXPIRED") {
    return { ok: true, alreadyProcessed: true, paymentStatus: "EXPIRED" };
  }

  if (params.outcome === "PAID") {
    if (existing.expiresAt <= now) {
      await prisma.order.updateMany({
        where: { id: existing.id, paymentStatus: "PENDING" },
        data: { status: "EXPIRED", paymentStatus: "EXPIRED" },
      });
      return { ok: true, alreadyProcessed: false, paymentStatus: "EXPIRED" };
    }

    const res = await prisma.order.updateMany({
      where: {
        id: existing.id,
        paymentStatus: "PENDING",
      },
      data: {
        status: "RECEIVED",
        paymentStatus: "PAID",
        paymentProvider: params.provider,
        paymentRef: params.providerRef,
        paymentEventId: params.eventId,
        paidAt: now,
      },
    });
    return {
      ok: true,
      alreadyProcessed: res.count === 0,
      paymentStatus: "PAID",
    };
  }

  if (params.outcome === "FAILED") {
    const res = await prisma.order.updateMany({
      where: { id: existing.id, paymentStatus: "PENDING" },
      data: {
        status: "PAYMENT_FAILED",
        paymentStatus: "FAILED",
        paymentEventId: params.eventId,
      },
    });
    return {
      ok: true,
      alreadyProcessed: res.count === 0,
      paymentStatus: "FAILED",
    };
  }

  const res = await prisma.order.updateMany({
    where: { id: existing.id, paymentStatus: "PENDING" },
    data: {
      status: "CANCELLED",
      paymentStatus: "CANCELLED",
      paymentEventId: params.eventId,
      cancelledAt: now,
    },
  });
  return {
    ok: true,
    alreadyProcessed: res.count === 0,
    paymentStatus: "CANCELLED",
  };
}

export function buildPublicOrderDto(
  order: {
    id: string;
    orderNumber: string;
    status: string;
    type: string;
    customerName: string;
    deliveryAddress: string | null;
    deliveryPostcode: string | null;
    scheduledFor: Date | null;
    subtotalCents: number;
    deliveryFeeCents: number;
    vatIncludedCents: number;
    totalCents: number;
    paymentStatus: string;
    paymentMethodHint: string | null;
    expiresAt: Date;
    paidAt: Date | null;
    createdAt: Date;
    items: Array<{
      id: string;
      menuItemId: string | null;
      nameSnapshot: string;
      unitPriceCentsSnapshot: number;
      quantity: number;
      selectedOptionsSnapshot: string;
      customerNote: string | null;
      lineTotalCents: number;
    }>;
  },
  settings: {
    address: string;
    phone: string;
    prepTimeMinutes: number;
    deliveryExtraMinutes: number;
  }
) {
  const eta = estimateOrderReadyLabel({
    type: order.type,
    scheduledFor: order.scheduledFor,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
    prepTimeMinutes: settings.prepTimeMinutes,
    deliveryExtraMinutes: settings.deliveryExtraMinutes,
  });

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    type: order.type as "DELIVERY" | "PICKUP",
    customerName: order.customerName,
    deliveryAddress: order.type === "DELIVERY" ? order.deliveryAddress : null,
    deliveryPostcode: order.type === "DELIVERY" ? order.deliveryPostcode : null,
    pickupAddress: settings.address,
    restaurantPhone: settings.phone,
    scheduledForIso: order.scheduledFor?.toISOString() ?? null,
    estimatedReadyLabel: eta.label,
    isScheduled: eta.isScheduled,
    subtotalCents: order.subtotalCents,
    deliveryFeeCents: order.deliveryFeeCents,
    vatIncludedCents: order.vatIncludedCents,
    totalCents: order.totalCents,
    paymentStatus: order.paymentStatus,
    paymentMethodHint: order.paymentMethodHint,
    expiresAtIso: order.expiresAt.toISOString(),
    paidAtIso: order.paidAt?.toISOString() ?? null,
    createdAtIso: order.createdAt.toISOString(),
    items: order.items.map((item) => {
      let parsedOptions: Array<{
        groupId: string;
        groupName: string;
        optionId: string;
        optionName: string;
        priceDeltaCents: number;
      }> = [];
      try {
        const raw = JSON.parse(item.selectedOptionsSnapshot);
        if (Array.isArray(raw)) parsedOptions = raw;
      } catch {
        parsedOptions = [];
      }
      return {
        id: item.id,
        menuItemId: item.menuItemId,
        name: item.nameSnapshot,
        unitPriceCents: item.unitPriceCentsSnapshot,
        quantity: item.quantity,
        selectedOptions: parsedOptions,
        customerNote: item.customerNote,
        lineTotalCents: item.lineTotalCents,
      };
    }),
  };
}

export { computeOrderTotals, parseJsonStringArray };

