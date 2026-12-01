"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, FulfillmentType } from "./cart";

export interface SavedGuestProfile {
  name: string;
  phone: string;
  email: string;
  address: string;
  postcode: string;
  deliveryNotes: string;
  rememberDetails: boolean;
}

export interface LastOrderSnapshot {
  orderId: string;
  orderNumber: string;
  totalCents: number;
  fulfillmentType: FulfillmentType;
  summaryLine: string;
  items: Omit<CartItem, "lineId">[];
  orderedAtIso: string;
}

interface GuestState {
  profile: SavedGuestProfile;
  lastOrder: LastOrderSnapshot | null;
  cookieConsent: "unset" | "essential" | "all";
  saveProfile: (profile: SavedGuestProfile) => void;
  clearProfile: () => void;
  saveLastOrder: (snapshot: LastOrderSnapshot) => void;
  setCookieConsent: (choice: "essential" | "all") => void;
}

const EMPTY_PROFILE: SavedGuestProfile = {
  name: "",
  phone: "",
  email: "",
  address: "",
  postcode: "",
  deliveryNotes: "",
  rememberDetails: true,
};

export const useGuestStore = create<GuestState>()(
  persist(
    (set) => ({
      profile: EMPTY_PROFILE,
      lastOrder: null,
      cookieConsent: "unset",
      saveProfile: (profile) =>
        set({
          profile: profile.rememberDetails ? profile : { ...EMPTY_PROFILE, rememberDetails: false },
        }),
      clearProfile: () => set({ profile: { ...EMPTY_PROFILE, rememberDetails: false } }),
      saveLastOrder: (lastOrder) => set({ lastOrder }),
      setCookieConsent: (cookieConsent) => set({ cookieConsent }),
    }),
    {
      name: "trendyz-guest-v1",
    }
  )
);
