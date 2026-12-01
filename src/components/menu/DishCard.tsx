"use client";

import React from "react";
import { Plus, Flame, Sparkles } from "lucide-react";
import { DishArtwork } from "@/components/brand/DishArtwork";
import { AllergenIcon } from "@/components/brand/AllergenIcon";
import { Badge } from "@/components/ui/Badge";
import { en } from "@/i18n/en";
import { formatEur } from "@/lib/pricing";
import type { MenuItemDto } from "@/lib/menu-types";

export interface DishCardProps {
  item: MenuItemDto;
  onOpenSheet: (item: MenuItemDto) => void;
  layout?: "horizontal" | "card";
}

export function DishCard({
  item,
  onOpenSheet,
  layout = "card",
}: DishCardProps) {
  const soldOut = !item.isAvailable;
  const requiresSelection = item.optionGroups.some((g) => g.isRequired && g.isSwallowGroup);
  const showSpicySticker = item.spiceLevel === "HOT" || item.dietaryTags.includes("spicy");

  if (layout === "horizontal") {
    return (
      <article
        className={`group flex w-[256px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-[var(--shadow-card)] transition-shadow hover:shadow-md md:w-auto ${
          soldOut ? "opacity-70" : ""
        }`}
      >
        <button
          type="button"
          onClick={() => onOpenSheet(item)}
          className="relative block aspect-[5/4] w-full overflow-hidden rounded-t-[20px] text-left cursor-pointer"
        >
          <DishArtwork
            imageUrl={item.imageUrl}
            alt={item.name}
            categorySlug={item.categorySlug}
            dishName={item.name}
            sizes="(max-width: 768px) 256px, 240px"
            priority
            className={`h-full w-full ${soldOut ? "grayscale-[50%]" : ""}`}
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {soldOut ? (
              <Badge tone="soldout">{en.menu.soldOutBadge}</Badge>
            ) : (
              <>
                {item.isPopular && (
                  <Badge tone="popular">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>{en.menu.popularBadge}</span>
                  </Badge>
                )}
                {showSpicySticker && (
                  <Badge tone="spicy">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    <span>{en.menu.spicyBadge}</span>
                  </Badge>
                )}
              </>
            )}
          </div>
        </button>

        <div className="flex flex-1 flex-col justify-between p-4">
          <button
            type="button"
            onClick={() => onOpenSheet(item)}
            className="text-left cursor-pointer"
          >
            <h3 className="font-display text-lg font-bold leading-snug text-ink hover:underline">
              {item.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-muted">
              {item.description}
            </p>
          </button>

          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="font-sans text-base font-bold text-ink tabular-nums">
              {formatEur(item.priceCents)}
            </span>

            {soldOut ? (
              <span className="inline-flex min-h-12 items-center rounded-full border border-line bg-subtle px-3 text-xs font-semibold text-ink-muted">
                {en.menu.soldOutBadge}
              </span>
            ) : requiresSelection ? (
              <button
                type="button"
                onClick={() => onOpenSheet(item)}
                className="inline-flex min-h-12 items-center gap-1 rounded-full bg-forest px-4 text-sm font-bold text-on-forest transition-transform hover:bg-forest-hover active:scale-[0.97] cursor-pointer"
              >
                <span>{en.menu.pickSwallowCta}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenSheet(item)}
                aria-label={`Add ${item.name} to order`}
                className="inline-flex h-12 min-w-12 items-center justify-center gap-1 rounded-full bg-forest px-3.5 text-sm font-bold text-on-forest transition-transform hover:bg-forest-hover active:scale-[0.96] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{en.menu.quickAddCta}</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group relative flex gap-3.5 rounded-[20px] border border-line bg-surface p-3.5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-md ${
        soldOut ? "opacity-75" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => onOpenSheet(item)}
        aria-label={`View details for ${item.name}`}
        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-[16px] sm:h-32 sm:w-32 cursor-pointer"
      >
        <DishArtwork
          imageUrl={item.imageUrl}
          alt={item.name}
          categorySlug={item.categorySlug}
          dishName={item.name}
          sizes="(max-width: 640px) 112px, 128px"
          className={`h-full w-full ${soldOut ? "grayscale-[55%]" : ""}`}
          compact
        />
      </button>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenSheet(item)}
          className="text-left cursor-pointer"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-display text-lg font-bold leading-tight text-ink group-hover:underline">
              {item.name}
            </h3>
            {soldOut ? (
              <Badge tone="soldout">{en.menu.soldOutBadge}</Badge>
            ) : (
              <>
                {item.isPopular && (
                  <Badge tone="popular">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    <span>{en.menu.popularBadge}</span>
                  </Badge>
                )}
                {showSpicySticker && (
                  <Badge tone="spicy">
                    <Flame className="h-3 w-3" aria-hidden="true" />
                    <span>{en.menu.spicyBadge}</span>
                  </Badge>
                )}
              </>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink-muted">
            {item.description}
          </p>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
          <div className="space-y-1.5">
            <span className="block font-sans text-base font-bold text-ink tabular-nums">
              {formatEur(item.priceCents)}
            </span>
            {item.allergens.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {item.allergens.slice(0, 3).map((a) => (
                  <AllergenIcon key={a} id={a} />
                ))}
                {item.allergens.length > 3 && (
                  <span className="inline-flex items-center rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                    +{item.allergens.length - 3}
                  </span>
                )}
              </div>
            )}
          </div>

          {soldOut ? (
            <span className="inline-flex min-h-12 items-center rounded-full border border-line bg-subtle px-3.5 text-xs font-bold text-ink-muted">
              {en.menu.soldOutBadge}
            </span>
          ) : requiresSelection ? (
            <button
              type="button"
              onClick={() => onOpenSheet(item)}
              className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-forest px-4 text-sm font-bold text-on-forest transition-transform hover:bg-forest-hover active:scale-[0.97] cursor-pointer"
            >
              {en.menu.pickSwallowCta}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenSheet(item)}
              aria-label={`Add ${item.name} to order`}
              className="inline-flex h-12 min-w-12 shrink-0 items-center justify-center rounded-full bg-forest text-on-forest transition-transform hover:bg-forest-hover active:scale-[0.96] cursor-pointer"
            >
              <Plus className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

