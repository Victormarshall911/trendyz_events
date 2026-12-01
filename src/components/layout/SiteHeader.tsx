"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { OpenStatusBadge } from "@/components/brand/OpenStatusBadge";
import { en } from "@/i18n/en";
import type { StoreStatus } from "@/lib/hours";
import { useCartStore, getCartTotals } from "@/store/cart";
import { formatEur } from "@/lib/pricing";

export function SiteHeader({ status }: { status: StoreStatus }) {
  const pathname = usePathname();
  const items = useCartStore((s) => s.items);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);
  const { count, subtotalCents } = getCartTotals(items);

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-3 px-4 md:h-[72px] md:px-6 lg:px-8">
        <div className="flex items-center gap-3 md:gap-5">
          <Link href="/" className="rounded-lg py-1 focus-visible:outline-offset-4" aria-label={en.brand.fullName}>
            <Wordmark compactOnMobile size="header" />
          </Link>

          <div className="lg:hidden">
            <OpenStatusBadge status={status} compact />
          </div>
          <div className="hidden lg:block">
            <OpenStatusBadge status={status} />
          </div>
        </div>

        <nav aria-label="Primary navigation" className="flex items-center gap-2 lg:gap-4">
          <Link
            href="/menu"
            className={`hidden min-h-12 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors md:inline-flex lg:px-4 ${
              pathname === "/menu"
                ? "bg-subtle text-ink"
                : "text-ink-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            {en.nav.menu}
          </Link>
          <Link
            href="/about"
            className={`hidden min-h-12 items-center whitespace-nowrap rounded-full px-3 text-[15px] font-semibold transition-colors md:inline-flex lg:px-4 ${
              pathname === "/about"
                ? "bg-subtle text-ink"
                : "text-ink-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            {en.nav.about}
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label={`Open cart (${count} items)`}
            className="hidden min-h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-line-input/60 bg-surface px-3.5 text-[15px] font-bold text-ink transition-transform active:scale-[0.97] hover:bg-subtle md:inline-flex lg:px-4 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-forest" aria-hidden="true" />
            <span className="tabular-nums">{count}</span>
            {count > 0 && (
              <span className="hidden text-ink-muted tabular-nums lg:inline">
                · {formatEur(subtotalCents)}
              </span>
            )}
          </button>

          <Link
            href="/menu"
            className="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full bg-forest px-4 py-2 text-[15px] font-bold text-on-forest transition-transform hover:bg-forest-hover active:scale-[0.97] md:min-h-12 md:px-5"
          >
            {en.nav.orderNow}
          </Link>
        </nav>
      </div>
    </header>
  );
}

