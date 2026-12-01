import { prisma } from "@/lib/db";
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

const DEFAULT_SETTINGS: LiveStoreData["settings"] = {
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

const DEFAULT_HOURS: LiveStoreData["hours"] = Array.from({ length: 7 }, (_, dayOfWeek) => ({
  dayOfWeek,
  rangeIndex: 0,
  openTime: "11:00",
  closeTime: "00:00",
  isClosed: false,
}));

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

/** Graceful fallback for layout/storefront rendering if the database is unreachable or uninitialized. */
export async function getLiveStoreDataSafe(): Promise<LiveStoreData & { dbReady: boolean }> {
  try {
    const data = await getLiveStoreData();
    return { ...data, dbReady: true };
  } catch (err) {
    console.error("Database unavailable in getLiveStoreDataSafe:", err);
    const offlineSettings = {
      ...DEFAULT_SETTINGS,
      orderingEnabled: false,
      pauseMessage: "Online ordering is temporarily unavailable. Please call +34 631 611 759.",
    };
    const status = evaluateStoreStatus({
      ranges: DEFAULT_HOURS,
      prepTimeMinutes: offlineSettings.prepTimeMinutes,
      deliveryExtraMinutes: offlineSettings.deliveryExtraMinutes,
      deliveryCutoffMinutes: offlineSettings.deliveryCutoffMinutes,
      pickupCutoffMinutes: offlineSettings.pickupCutoffMinutes,
      orderingEnabled: false,
      pauseMessage: offlineSettings.pauseMessage,
    });
    return {
      status,
      settings: offlineSettings,
      hours: DEFAULT_HOURS,
      zones: [],
      dbReady: false,
    };
  }
}
