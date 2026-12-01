import { prisma, resolveDatabaseConnection } from "@/lib/db";
import {
  DEFAULT_DELIVERY_ZONE,
  DEFAULT_OPENING_HOURS,
  DEFAULT_SETTINGS,
} from "@/lib/default-catalog";
import { evaluateStoreStatus, type StoreStatus } from "@/lib/hours";

export interface LiveStoreData {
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
}

function buildDefaultStoreData(): LiveStoreData {
  const settings = { ...DEFAULT_SETTINGS };
  const hours = DEFAULT_OPENING_HOURS;
  const zones = [
    {
      id: DEFAULT_DELIVERY_ZONE.id,
      name: DEFAULT_DELIVERY_ZONE.name,
      postcodes: JSON.stringify(DEFAULT_DELIVERY_ZONE.postcodes),
      feeCents: DEFAULT_DELIVERY_ZONE.feeCents,
      minOrderCents: DEFAULT_DELIVERY_ZONE.minOrderCents,
      estimatedMinutes: DEFAULT_DELIVERY_ZONE.estimatedMinutes,
      isActive: DEFAULT_DELIVERY_ZONE.isActive,
    },
  ];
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

export async function getLiveStoreData(): Promise<LiveStoreData> {
  const [settingsRow, hours, zones] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "default" } }),
    prisma.openingHours.findMany({ orderBy: [{ dayOfWeek: "asc" }, { rangeIndex: "asc" }] }),
    prisma.deliveryZone.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
  ]);

  const settings = settingsRow ?? DEFAULT_SETTINGS;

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

/** Falls back cleanly to canonical defaults when no DB is configured (e.g. UI preview deployments). */
export async function getLiveStoreDataSafe(): Promise<LiveStoreData> {
  if (!resolveDatabaseConnection().url) {
    return buildDefaultStoreData();
  }
  try {
    return await getLiveStoreData();
  } catch (err) {
    console.warn("Falling back to default store data (DB query failed):", err);
    return buildDefaultStoreData();
  }
}
