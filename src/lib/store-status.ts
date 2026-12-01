import { prisma } from "@/lib/db";
import { evaluateStoreStatus, type StoreStatus } from "@/lib/hours";

export async function getLiveStoreData(): Promise<{
  status: StoreStatus;
  settings: {
    restaurantName: string;
    phone: string;
    email: string;
    address: string;
    prepTimeMinutes: number;
    deliveryExtraMinutes: number;
    deliveryCutoffMinutes: number;
    pickupCutoffMinutes: number;
    deliveryEnabled: boolean;
    orderingEnabled: boolean;
    pauseMessage: string | null;
  };
  hours: Array<{
    dayOfWeek: number;
    rangeIndex: number;
    openTime: string;
    closeTime: string;
    isClosed: boolean;
  }>;
  zones: Array<{
    id: string;
    name: string;
    postcodes: string;
    feeCents: number;
    minOrderCents: number;
    estimatedMinutes: number;
    isActive: boolean;
  }>;
}> {
  const [settingsRow, hours, zones] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "default" } }),
    prisma.openingHours.findMany({ orderBy: [{ dayOfWeek: "asc" }, { rangeIndex: "asc" }] }),
    prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const settings = settingsRow ?? {
    restaurantName: "TRENDYZ EVENTS N KITCHEN",
    phone: "+34 631 611 759",
    email: "orders@placeholder.trendyzevents.example",
    address: "Passatge Pico del Veleta 8, 07008 Palma de Mallorca, Illes Balears, Spain",
    prepTimeMinutes: 25,
    deliveryExtraMinutes: 20,
    deliveryCutoffMinutes: 30,
    pickupCutoffMinutes: 30,
    deliveryEnabled: true,
    orderingEnabled: true,
    pauseMessage: null,
  };

  const status = evaluateStoreStatus({
    ranges: hours,
    prepTimeMinutes: settings.prepTimeMinutes,
    deliveryExtraMinutes: settings.deliveryExtraMinutes,
    deliveryCutoffMinutes: settings.deliveryCutoffMinutes,
    pickupCutoffMinutes: settings.pickupCutoffMinutes,
    orderingEnabled: settings.orderingEnabled,
    pauseMessage: settings.pauseMessage,
  });

  return { status, settings, hours, zones };
}

