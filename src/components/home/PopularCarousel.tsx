"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { DishCard } from "@/components/menu/DishCard";
import { DishSheet } from "@/components/menu/DishSheet";
import { en } from "@/i18n/en";
import { useCartStore } from "@/store/cart";
import type { MenuItemDto } from "@/lib/menu-types";

export function PopularCarousel({ dishes }: { dishes: MenuItemDto[] }) {
  const [selectedDish, setSelectedDish] = useState<MenuItemDto | null>(null);
  const addItem = useCartStore((s) => s.addItem);
  const updateItemLine = useCartStore((s) => s.updateItemLine);

  return (
    <section className="mx-auto mt-10 max-w-[1240px] px-4 md:mt-14 md:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[32px]">
            {en.home.popularHeading}
          </h2>
          <p className="mt-1 text-[15px] text-ink-muted">{en.home.popularSubheading}</p>
        </div>
        <Link
          href="/menu"
          className="inline-flex min-h-12 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-bold text-forest hover:bg-subtle"
        >
          <span>{en.home.seeFullMenu}</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="-mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-5">
        {dishes.map((dish) => (
          <DishCard
            key={dish.id}
            item={dish}
            layout="horizontal"
            onOpenSheet={setSelectedDish}
          />
        ))}
      </div>

      <DishSheet
        item={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={addItem}
        onUpdate={updateItemLine}
      />
    </section>
  );
}
