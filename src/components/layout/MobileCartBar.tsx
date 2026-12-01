"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { en } from "@/i18n/en";
import { formatEur } from "@/lib/pricing";
import { useCartStore, getCartTotals } from "@/store/cart";

export function MobileCartBar() {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const lastAddedAt = useCartStore((s) => s.lastAddedAt);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const { count, subtotalCents } = getCartTotals(items);

  if (count === 0) return null;
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/checkout") || pathname?.startsWith("/order")) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-elevated/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
      <button
        key={lastAddedAt}
        type="button"
        onClick={() => setDrawerOpen(true)}
        className="animate-cart-bounce flex min-h-[54px] w-full items-center justify-between rounded-full bg-forest px-4 py-2.5 text-on-forest shadow-lg transition-transform active:scale-[0.98] cursor-pointer"
      >
        <span className="flex items-center gap-2.5">
          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-palm px-2 text-sm font-extrabold text-on-palm tabular-nums">
            {count}
          </span>
          <span className="text-base font-bold tabular-nums">{formatEur(subtotalCents)}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 text-base font-bold">
          <span>{en.nav.viewOrder}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}

