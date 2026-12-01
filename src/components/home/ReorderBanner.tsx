"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { en } from "@/i18n/en";
import { formatEur } from "@/lib/pricing";
import { useCartStore } from "@/store/cart";
import { useGuestStore } from "@/store/guest";

export function ReorderBanner() {
  const lastOrder = useGuestStore((s) => s.lastOrder);
  const replaceWithReorder = useCartStore((s) => s.replaceWithReorder);
  const setDrawerOpen = useCartStore((s) => s.setDrawerOpen);

  if (!lastOrder || lastOrder.items.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto mt-6 max-w-[1240px] px-4 md:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 rounded-[20px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] sm:flex-row sm:items-center sm:p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-forest">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{en.home.reorderTitle}</span>
          </div>
          <p className="font-display text-lg font-bold text-ink">{lastOrder.summaryLine}</p>
          <p className="text-sm text-ink-muted tabular-nums">
            Last order #{lastOrder.orderNumber} · {formatEur(lastOrder.totalCents)}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => {
            replaceWithReorder(lastOrder.items, lastOrder.fulfillmentType);
            setDrawerOpen(true);
          }}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>{en.home.reorderCta}</span>
        </Button>
      </div>
    </section>
  );
}

