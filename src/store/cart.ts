"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { buildCartLineMergeKey, computeItemUnitCents } from "@/lib/pricing";

export interface CartSelectedOption {
  groupId: string;
  groupName: string;
  optionId: string;
  optionName: string;
  priceDeltaCents: number;
}

export interface CartItem {
  lineId: string;
  menuItemId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  basePriceCents: number;
  quantity: number;
  selectedOptions: CartSelectedOption[];
  customerNote?: string;
}

export type FulfillmentType = "DELIVERY" | "PICKUP";

interface CartState {
  items: CartItem[];
  fulfillmentType: FulfillmentType;
  lastAddedAt: number;
  announcement: string;
  isDrawerOpen: boolean;
  editingLineId: string | null;
  setFulfillmentType: (mode: FulfillmentType) => void;
  setDrawerOpen: (open: boolean) => void;
  setEditingLineId: (lineId: string | null) => void;
  addItem: (item: Omit<CartItem, "lineId">) => void;
  updateItemLine: (lineId: string, updated: Omit<CartItem, "lineId">) => void;
  acceptUpdatedLinePrice: (
    lineId: string,
    liveBasePriceCents: number,
    liveOptions: CartSelectedOption[]
  ) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  replaceWithReorder: (items: Omit<CartItem, "lineId">[], mode?: FulfillmentType) => void;
  clearCart: () => void;
}

function getMergeSig(item: Omit<CartItem, "lineId">): string {
  return buildCartLineMergeKey({
    menuItemId: item.menuItemId,
    selectedOptionIds: item.selectedOptions.map((o) => o.optionId),
    customerNote: item.customerNote,
  });
}

export function getCartItemUnitCents(
  item: Pick<CartItem, "basePriceCents" | "selectedOptions">
): number {
  return computeItemUnitCents(
    item.basePriceCents,
    item.selectedOptions.map((o) => o.priceDeltaCents)
  );
}

export function getCartTotals(items: CartItem[]) {
  let count = 0;
  let subtotalCents = 0;
  for (const item of items) {
    count += item.quantity;
    subtotalCents += getCartItemUnitCents(item) * item.quantity;
  }
  return { count, subtotalCents };
}

function formatCountAnnouncement(prefix: string, items: CartItem[]) {
  const { count } = getCartTotals(items);
  return `${prefix}, ${count} ${count === 1 ? "item" : "items"} in your order.`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      fulfillmentType: "DELIVERY",
      lastAddedAt: 0,
      announcement: "",
      isDrawerOpen: false,
      editingLineId: null,
      setFulfillmentType: (mode) => set({ fulfillmentType: mode }),
      setDrawerOpen: (open) => set({ isDrawerOpen: open }),
      setEditingLineId: (editingLineId) => set({ editingLineId }),
      addItem: (incoming) =>
        set((state) => {
          const sig = getMergeSig(incoming);
          const existing = state.items.find((x) => getMergeSig(x) === sig);
          let nextItems: CartItem[];
          if (existing) {
            nextItems = state.items.map((x) =>
              x.lineId === existing.lineId
                ? { ...x, quantity: x.quantity + incoming.quantity }
                : x
            );
          } else {
            const lineId = `${incoming.menuItemId}-${Date.now().toString(36)}-${Math.random()
              .toString(36)
              .slice(2, 6)}`;
            nextItems = [...state.items, { ...incoming, lineId }];
          }
          return {
            lastAddedAt: Date.now(),
            items: nextItems,
            announcement: formatCountAnnouncement(`${incoming.name} added`, nextItems),
          };
        }),
      updateItemLine: (lineId, updated) =>
        set((state) => {
          const targetSig = getMergeSig(updated);
          const otherDuplicate = state.items.find(
            (x) => x.lineId !== lineId && getMergeSig(x) === targetSig
          );
          let nextItems: CartItem[];
          if (otherDuplicate) {
            nextItems = state.items
              .filter((x) => x.lineId !== lineId)
              .map((x) =>
                x.lineId === otherDuplicate.lineId
                  ? { ...x, quantity: x.quantity + updated.quantity }
                  : x
              );
          } else {
            nextItems = state.items.map((x) =>
              x.lineId === lineId ? { ...updated, lineId } : x
            );
          }
          return {
            lastAddedAt: Date.now(),
            items: nextItems,
            editingLineId: null,
            announcement: formatCountAnnouncement(`${updated.name} updated`, nextItems),
          };
        }),
      acceptUpdatedLinePrice: (lineId, liveBasePriceCents, liveOptions) =>
        set((state) => {
          const nextItems = state.items.map((x) =>
            x.lineId === lineId
              ? { ...x, basePriceCents: liveBasePriceCents, selectedOptions: liveOptions }
              : x
          );
          return {
            items: nextItems,
            announcement: formatCountAnnouncement("Price updated", nextItems),
          };
        }),
      updateQuantity: (lineId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            const nextItems = state.items.filter((x) => x.lineId !== lineId);
            return {
              items: nextItems,
              announcement: formatCountAnnouncement("Item removed", nextItems),
            };
          }
          const nextItems = state.items.map((x) =>
            x.lineId === lineId ? { ...x, quantity } : x
          );
          return {
            items: nextItems,
            announcement: formatCountAnnouncement("Quantity updated", nextItems),
          };
        }),
      removeItem: (lineId) =>
        set((state) => {
          const nextItems = state.items.filter((x) => x.lineId !== lineId);
          return {
            items: nextItems,
            announcement: formatCountAnnouncement("Item removed", nextItems),
          };
        }),
      replaceWithReorder: (incoming, mode) =>
        set((state) => {
          const nextItems = incoming.map((item, idx) => ({
            ...item,
            lineId: `${item.menuItemId}-re-${Date.now().toString(36)}-${idx}`,
          }));
          return {
            fulfillmentType: mode ?? state.fulfillmentType,
            lastAddedAt: Date.now(),
            items: nextItems,
            announcement: formatCountAnnouncement("Previous order loaded", nextItems),
          };
        }),
      clearCart: () => set({ items: [], lastAddedAt: 0, announcement: "" }),
    }),
    {
      name: "trendyz-cart-v1",
      partialize: (state) => ({
        items: state.items,
        fulfillmentType: state.fulfillmentType,
      }),
    }
  )
);
