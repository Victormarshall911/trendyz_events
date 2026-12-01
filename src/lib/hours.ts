/**
 * Pure restaurant opening-hours engine in Europe/Madrid timezone.
 * Supports multiple ranges per day, closed days, midnight rollover (e.g. 11:00 -> 00:00),
 * and separate last-order cutoffs for delivery vs pickup.
 */

export const RESTAURANT_TIMEZONE = "Europe/Madrid";

export interface OpeningRangeRecord {
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
  rangeIndex: number;
  openTime: string; // "HH:mm"
  closeTime: string; // "HH:mm"; close <= open rolls past midnight onto next day
  isClosed: boolean;
}

export interface HoursEvaluationInput {
  now?: Date;
  ranges: OpeningRangeRecord[];
  prepTimeMinutes: number;
  deliveryExtraMinutes?: number;
  deliveryCutoffMinutes: number;
  pickupCutoffMinutes: number;
  orderingEnabled: boolean;
  pauseMessage?: string | null;
}

export interface StoreStatus {
  isOpenNow: boolean;
  canAcceptAsapDelivery: boolean;
  canAcceptAsapPickup: boolean;
  orderingEnabled: boolean;
  headlineBadge: string;
  sublineText: string;
  nextOpeningLabel: string | null;
  currentCloseTimeLabel: string | null;
}

export interface TimeSlot {
  iso: string;
  label: string;
  dayLabel: string;
}

interface MadridParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  dayOfWeek: number;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const MADRID_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: RESTAURANT_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  weekday: "short",
  hour12: false,
});

export function getMadridParts(date: Date): MadridParts {
  const parts = MADRID_FORMATTER.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const hourRaw = Number(get("hour"));
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: hourRaw === 24 ? 0 : hourRaw,
    minute: Number(get("minute")),
    dayOfWeek: WEEKDAY_MAP[get("weekday")] ?? 0,
  };
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

/** Build UTC timestamp corresponding to a calendar wall-clock time in Europe/Madrid. */
export function madridLocalToDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): Date {
  // Initial guess in UTC, then adjust by offset difference in Europe/Madrid
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0));
  const actual = getMadridParts(guess);
  const targetMinutes = Date.UTC(year, month - 1, day, hour, minute) / 60000;
  const actualMinutes =
    Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute) / 60000;
  const diffMs = (targetMinutes - actualMinutes) * 60000;
  return new Date(guess.getTime() + diffMs);
}

interface ResolvedInterval {
  serviceDayOffset: number; // -1 yesterday, 0 today, +1 tomorrow...
  openDate: Date;
  closeDate: Date;
  closeTimeLabel: string;
  openTimeLabel: string;
}

function buildIntervalsForDayOffset(
  baseMadrid: MadridParts,
  dayOffset: number,
  ranges: OpeningRangeRecord[]
): ResolvedInterval[] {
  const anchor = new Date(Date.UTC(baseMadrid.year, baseMadrid.month - 1, baseMadrid.day + dayOffset, 12, 0));
  const y = anchor.getUTCFullYear();
  const m = anchor.getUTCMonth() + 1;
  const d = anchor.getUTCDate();
  const dow = anchor.getUTCDay();

  return ranges
    .filter((r) => r.dayOfWeek === dow && !r.isClosed)
    .sort((a, b) => a.rangeIndex - b.rangeIndex)
    .map((r) => {
      const openMin = parseTimeToMinutes(r.openTime);
      const closeMin = parseTimeToMinutes(r.closeTime);
      const openDate = madridLocalToDate(y, m, d, Math.floor(openMin / 60), openMin % 60);
      const rollsMidnight = closeMin <= openMin;
      const closeDayAnchor = new Date(
        Date.UTC(y, m - 1, d + (rollsMidnight ? 1 : 0), 12, 0)
      );
      const closeDate = madridLocalToDate(
        closeDayAnchor.getUTCFullYear(),
        closeDayAnchor.getUTCMonth() + 1,
        closeDayAnchor.getUTCDate(),
        Math.floor(closeMin / 60),
        closeMin % 60
      );
      return {
        serviceDayOffset: dayOffset,
        openDate,
        closeDate,
        openTimeLabel: r.openTime,
        closeTimeLabel: r.closeTime,
      };
    });
}

function formatCloseReadable(hhmm: string): string {
  return hhmm === "00:00" ? "midnight" : hhmm;
}

export function evaluateStoreStatus(input: HoursEvaluationInput): StoreStatus {
  const now = input.now ?? new Date();
  const madridNow = getMadridParts(now);

  // Check yesterday (-1) for overnight rollover, today (0), and upcoming days (1..7)
  const intervals = [-1, 0, 1, 2, 3, 4, 5, 6, 7].flatMap((offset) =>
    buildIntervalsForDayOffset(madridNow, offset, input.ranges)
  );

  const activeInterval = intervals.find(
    (iv) => now.getTime() >= iv.openDate.getTime() && now.getTime() < iv.closeDate.getTime()
  );

  if (!input.orderingEnabled) {
    return {
      isOpenNow: Boolean(activeInterval),
      canAcceptAsapDelivery: false,
      canAcceptAsapPickup: false,
      orderingEnabled: false,
      headlineBadge: "Ordering paused",
      sublineText: input.pauseMessage?.trim() || "Online orders are temporarily paused.",
      nextOpeningLabel: null,
      currentCloseTimeLabel: activeInterval ? formatCloseReadable(activeInterval.closeTimeLabel) : null,
    };
  }

  if (activeInterval) {
    const msLeft = activeInterval.closeDate.getTime() - now.getTime();
    const canAcceptAsapDelivery = msLeft > input.deliveryCutoffMinutes * 60_000;
    const canAcceptAsapPickup = msLeft > input.pickupCutoffMinutes * 60_000;
    const closeReadable = formatCloseReadable(activeInterval.closeTimeLabel);

    let sublineText = `Open until ${closeReadable}`;
    if (!canAcceptAsapDelivery && !canAcceptAsapPickup) {
      sublineText = `Closing at ${closeReadable} · Pre-order for tomorrow`;
    } else if (!canAcceptAsapDelivery && canAcceptAsapPickup) {
      sublineText = `Open until ${closeReadable} · Pickup ASAP only`;
    }

    return {
      isOpenNow: true,
      canAcceptAsapDelivery,
      canAcceptAsapPickup,
      orderingEnabled: true,
      headlineBadge: "Open now",
      sublineText,
      nextOpeningLabel: null,
      currentCloseTimeLabel: closeReadable,
    };
  }

  // Closed: find next upcoming interval
  const nextInterval = intervals.find((iv) => iv.openDate.getTime() > now.getTime());
  if (!nextInterval) {
    return {
      isOpenNow: false,
      canAcceptAsapDelivery: false,
      canAcceptAsapPickup: false,
      orderingEnabled: true,
      headlineBadge: "Closed",
      sublineText: "Check back soon for opening hours",
      nextOpeningLabel: null,
      currentCloseTimeLabel: null,
    };
  }

  const nextParts = getMadridParts(nextInterval.openDate);
  const isSameDay =
    nextParts.year === madridNow.year &&
    nextParts.month === madridNow.month &&
    nextParts.day === madridNow.day;

  const tomorrowAnchor = new Date(
    Date.UTC(madridNow.year, madridNow.month - 1, madridNow.day + 1, 12, 0)
  );
  const isTomorrow =
    nextParts.year === tomorrowAnchor.getUTCFullYear() &&
    nextParts.month === tomorrowAnchor.getUTCMonth() + 1 &&
    nextParts.day === tomorrowAnchor.getUTCDate();

  let dayWord = new Intl.DateTimeFormat("en-GB", {
    timeZone: RESTAURANT_TIMEZONE,
    weekday: "long",
  }).format(nextInterval.openDate);
  if (isSameDay) dayWord = "today";
  else if (isTomorrow) dayWord = "tomorrow";

  const nextOpeningLabel = `Opens ${dayWord} at ${nextInterval.openTimeLabel}`;

  return {
    isOpenNow: false,
    canAcceptAsapDelivery: false,
    canAcceptAsapPickup: false,
    orderingEnabled: true,
    headlineBadge: "Closed",
    sublineText: nextOpeningLabel,
    nextOpeningLabel,
    currentCloseTimeLabel: null,
  };
}

/** Generate 15-minute scheduled order slots across upcoming open service days respecting cutoff & prep time. */
export function generateAvailableSlots(
  input: HoursEvaluationInput,
  orderType: "DELIVERY" | "PICKUP"
): TimeSlot[] {
  if (!input.orderingEnabled) return [];
  const now = input.now ?? new Date();
  const madridNow = getMadridParts(now);

  const cutoffMin =
    orderType === "DELIVERY" ? input.deliveryCutoffMinutes : input.pickupCutoffMinutes;
  const leadMinutes =
    input.prepTimeMinutes + (orderType === "DELIVERY" ? input.deliveryExtraMinutes ?? 20 : 0);
  const earliestAllowedMs = now.getTime() + leadMinutes * 60_000;

  const intervals = [-1, 0, 1, 2, 3, 4, 5, 6, 7].flatMap((offset) =>
    buildIntervalsForDayOffset(madridNow, offset, input.ranges)
  );

  const tomorrowAnchor = new Date(
    Date.UTC(madridNow.year, madridNow.month - 1, madridNow.day + 1, 12, 0)
  );

  const slots: TimeSlot[] = [];
  const stepMs = 15 * 60_000;
  let openDaysWithSlots = 0;

  for (const iv of intervals) {
    const lastSlotMs = iv.closeDate.getTime() - cutoffMin * 60_000;
    const firstServiceSlotMs = iv.openDate.getTime() + leadMinutes * 60_000;
    const startMs = Math.max(firstServiceSlotMs, earliestAllowedMs);
    let cursorMs = Math.ceil(startMs / stepMs) * stepMs;

    if (cursorMs > lastSlotMs) continue;

    while (cursorMs <= lastSlotMs) {
      const slotDate = new Date(cursorMs);
      const slotParts = getMadridParts(slotDate);
      const isToday =
        slotParts.year === madridNow.year &&
        slotParts.month === madridNow.month &&
        slotParts.day === madridNow.day;
      const isTomorrow =
        slotParts.year === tomorrowAnchor.getUTCFullYear() &&
        slotParts.month === tomorrowAnchor.getUTCMonth() + 1 &&
        slotParts.day === tomorrowAnchor.getUTCDate();

      const dayLabel = isToday
        ? "Today"
        : isTomorrow
          ? "Tomorrow"
          : new Intl.DateTimeFormat("en-GB", {
              timeZone: RESTAURANT_TIMEZONE,
              weekday: "short",
            }).format(slotDate);

      const hh = String(slotParts.hour).padStart(2, "0");
      const mm = String(slotParts.minute).padStart(2, "0");
      slots.push({
        iso: slotDate.toISOString(),
        label: `${hh}:${mm}`,
        dayLabel,
      });
      cursorMs += stepMs;
    }

    openDaysWithSlots += 1;
    if (openDaysWithSlots >= 2) break;
  }

  return slots;
}

