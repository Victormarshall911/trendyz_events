import { parseJsonStringArray } from "./allergens";

export interface DeliveryZoneInput {
  id: string;
  name: string;
  postcodes: string; // JSON string[]
  feeCents: number;
  minOrderCents: number;
  estimatedMinutes: number;
  isActive: boolean;
}

export interface ZoneLookupResult {
  matched: boolean;
  zone?: {
    id: string;
    name: string;
    feeCents: number;
    minOrderCents: number;
    estimatedMinutes: number;
  };
  normalizedPostcode: string;
}

export function normalizePostcode(postcode: string): string {
  return postcode.replace(/\s+/g, "").trim();
}

export function findDeliveryZoneForPostcode(
  postcode: string,
  zones: DeliveryZoneInput[]
): ZoneLookupResult {
  const normalized = normalizePostcode(postcode);
  if (!/^\d{5}$/.test(normalized)) {
    return { matched: false, normalizedPostcode: normalized };
  }

  for (const z of zones) {
    if (!z.isActive) continue;
    const codes = parseJsonStringArray(z.postcodes);
    if (codes.includes(normalized)) {
      return {
        matched: true,
        normalizedPostcode: normalized,
        zone: {
          id: z.id,
          name: z.name,
          feeCents: z.feeCents,
          minOrderCents: z.minOrderCents,
          estimatedMinutes: z.estimatedMinutes,
        },
      };
    }
  }

  return { matched: false, normalizedPostcode: normalized };
}

export function checkMinimumOrder(subtotalCents: number, minOrderCents: number) {
  const remainingCents = Math.max(0, minOrderCents - subtotalCents);
  const progressPct =
    minOrderCents <= 0 ? 100 : Math.min(100, Math.round((subtotalCents / minOrderCents) * 100));
  return {
    met: remainingCents === 0,
    remainingCents,
    progressPct,
  };
}

