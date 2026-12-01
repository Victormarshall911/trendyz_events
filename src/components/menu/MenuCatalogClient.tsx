"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, X, ShieldAlert, Flame, Leaf, FishOff, Tag } from "lucide-react";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { ReorderBanner } from "@/components/home/ReorderBanner";
import { DishCard } from "@/components/menu/DishCard";
import { DishSheet } from "@/components/menu/DishSheet";
import { SwallowExplainer } from "@/components/menu/SwallowExplainer";
import { AllergenLegendSheet } from "@/components/menu/AllergenLegendSheet";
import { en } from "@/i18n/en";
import type { MenuItemDto, MenuPayloadDto } from "@/lib/menu-types";
import { useCartStore } from "@/store/cart";

type FilterKey = "spicy" | "vegetarian" | "fishFree" | "under12";

const FILTER_DEFS: Array<{
  key: FilterKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "spicy", label: en.menu.filters.spicy, icon: Flame },
  { key: "vegetarian", label: en.menu.filters.vegetarian, icon: Leaf },
  { key: "fishFree", label: en.menu.filters.fishFree, icon: FishOff },
  { key: "under12", label: en.menu.filters.under12, icon: Tag },
];

function matchesFilters(item: MenuItemDto, query: string, activeFilters: FilterKey[]): boolean {
  const q = query.trim().toLowerCase();
  if (q) {
    const haystack = `${item.name} ${item.description} ${item.categoryName}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  for (const f of activeFilters) {
    if (f === "spicy") {
      const isSpicy =
        item.spiceLevel === "MEDIUM" ||
        item.spiceLevel === "HOT" ||
        item.dietaryTags.includes("spicy");
      if (!isSpicy) return false;
    }
    if (f === "vegetarian") {
      if (!item.dietaryTags.includes("vegetarian")) return false;
    }
    if (f === "fishFree") {
      const noFish =
        item.dietaryTags.includes("fish-free") || !item.allergens.includes("fish");
      if (!noFish) return false;
    }
    if (f === "under12") {
      if (item.priceCents >= 1200) return false;
    }
  }

  return true;
}

export function MenuCatalogClient({
  initialData,
  initialDishSlug,
  initialEditLineId,
  initialEmptyCartNotice,
}: {
  initialData: MenuPayloadDto;
  initialDishSlug?: string;
  initialEditLineId?: string;
  initialEmptyCartNotice?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<FilterKey[]>([]);
  const [activeSectionId, setActiveSectionId] = useState<string>("popular");
  const [allergensOpen, setAllergensOpen] = useState(false);
  const [emptyCartBanner, setEmptyCartBanner] = useState(Boolean(initialEmptyCartNotice));

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const updateItemLine = useCartStore((s) => s.updateItemLine);
  const editingLineId = useCartStore((s) => s.editingLineId);
  const setEditingLineId = useCartStore((s) => s.setEditingLineId);

  const allDishes = useMemo(
    () => initialData.categories.flatMap((c) => c.items),
    [initialData.categories]
  );

  // Selected dish opened via click or initial ?dish=slug deep link
  const [clickedDish, setClickedDish] = useState<MenuItemDto | null>(() => {
    if (initialDishSlug) {
      return (
        initialData.categories
          .flatMap((c) => c.items)
          .find((d) => d.slug === initialDishSlug) ?? null
      );
    }
    return null;
  });

  // Dismissed initial editLine flag so closing once clears it
  const [dismissedEditParam, setDismissedEditParam] = useState(false);

  const activeEditLineId =
    editingLineId ?? (!dismissedEditParam ? initialEditLineId ?? null : null);

  const editingCartItem = useMemo(
    () => (activeEditLineId ? items.find((x) => x.lineId === activeEditLineId) ?? null : null),
    [activeEditLineId, items]
  );

  // Derive active sheet item cleanly without useEffect state syncing
  const sheetItem = useMemo(() => {
    if (editingCartItem) {
      return allDishes.find((d) => d.id === editingCartItem.menuItemId) ?? null;
    }
    return clickedDish;
  }, [editingCartItem, clickedDish, allDishes]);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isProgrammaticScrollRef = useRef(false);

  const handleCloseSheet = useCallback(() => {
    setClickedDish(null);
    setDismissedEditParam(true);
    setEditingLineId(null);
    if (
      typeof window !== "undefined" &&
      (window.location.search.includes("dish=") || window.location.search.includes("editLine="))
    ) {
      window.history.replaceState(null, "", "/menu");
    }
  }, [setEditingLineId]);

  const handleOpenItem = useCallback(
    (item: MenuItemDto) => {
      setDismissedEditParam(true);
      setEditingLineId(null);
      setClickedDish(item);
    },
    [setEditingLineId]
  );

  const toggleFilter = (key: FilterKey) => {
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const clearAllFilters = () => {
    setQuery("");
    setActiveFilters([]);
  };

  const filteredCategories = useMemo(() => {
    return initialData.categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => matchesFilters(item, query, activeFilters)),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [initialData.categories, query, activeFilters]);

  const filteredPopular = useMemo(() => {
    return allDishes.filter(
      (item) => item.isPopular && matchesFilters(item, query, activeFilters)
    );
  }, [allDishes, query, activeFilters]);

  const visibleCount = useMemo(
    () => filteredCategories.reduce((sum, c) => sum + c.items.length, 0),
    [filteredCategories]
  );

  const sectionTabs = useMemo(() => {
    const tabs: Array<{ id: string; label: string }> = [];
    if (filteredPopular.length > 0) {
      tabs.push({ id: "popular", label: en.menu.popularChip });
    }
    for (const cat of filteredCategories) {
      tabs.push({ id: cat.slug, label: cat.name });
    }
    return tabs;
  }, [filteredPopular.length, filteredCategories]);

  useEffect(() => {
    if (sectionTabs.length === 0) return;

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      const offset = 165;
      let currentId = sectionTabs[0].id;

      for (const tab of sectionTabs) {
        const el = sectionRefs.current[tab.id];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset) {
          currentId = tab.id;
        }
      }

      setActiveSectionId((prev) => (prev === currentId ? prev : currentId));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, [sectionTabs]);

  useEffect(() => {
    const btn = chipRefs.current[activeSectionId];
    if (!btn) return;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    btn.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeSectionId]);

  const scrollToSection = (id: string) => {
    const el = sectionRefs.current[id];
    if (!el) return;
    setActiveSectionId(id);
    isProgrammaticScrollRef.current = true;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const headerAndBarOffset = 148;
    const targetTop = el.getBoundingClientRect().top + window.scrollY - headerAndBarOffset;
    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReduced ? "auto" : "smooth",
    });
    window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 450);
  };

  const hasActiveSearchOrFilter = query.trim().length > 0 || activeFilters.length > 0;

  return (
    <div className="pb-28 md:pb-16">
      <div className="mx-auto max-w-[1240px] px-4 pt-6 md:px-6 lg:px-8">
        {emptyCartBanner && items.length === 0 && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-status-closed/30 bg-status-closed-bg px-4 py-3 text-sm font-semibold text-status-closed">
            <span>{en.checkout.emptyCartNotice}</span>
            <button
              type="button"
              onClick={() => setEmptyCartBanner(false)}
              aria-label="Dismiss notice"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="flex items-start justify-between gap-3 sm:items-end">
          <div>
            <h1 className="font-display text-[32px] font-extrabold leading-none tracking-tight text-ink md:text-[44px]">
              {en.menu.title}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-ink-muted">{en.menu.subtitle}</p>
          </div>

          <button
            type="button"
            onClick={() => setAllergensOpen(true)}
            className="inline-flex min-h-12 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-input/60 bg-surface px-3.5 text-xs font-bold text-ink transition-colors hover:bg-subtle sm:px-4 sm:text-sm cursor-pointer"
          >
            <ShieldAlert className="h-4 w-4 text-forest" aria-hidden="true" />
            <span>{en.menu.allergenButton}</span>
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={en.menu.searchPlaceholder}
              aria-label={en.menu.searchPlaceholder}
              className="min-h-12 w-full rounded-full border border-line-input bg-surface py-2.5 pr-12 pl-11 text-base text-ink placeholder:text-ink-muted/75 focus:border-forest"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={en.menu.searchClearLabel}
                className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {FILTER_DEFS.map(({ key, label, icon: Icon }) => {
              const active = activeFilters.includes(key);
              return (
                <Chip key={key} active={active} onClick={() => toggleFilter(key)}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Chip>
              );
            })}
            {hasActiveSearchOrFilter && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-12 shrink-0 px-3 text-sm font-bold text-forest underline underline-offset-4 cursor-pointer"
              >
                {en.menu.clearFilters}
              </button>
            )}
          </div>

          {hasActiveSearchOrFilter && (
            <p className="text-sm font-semibold text-ink-muted tabular-nums">
              {en.menu.resultsCount
                .replace("{count}", String(visibleCount))
                .replace("{total}", String(allDishes.length))}
            </p>
          )}
        </div>
      </div>

      {sectionTabs.length > 0 && (
        <div className="sticky top-16 z-30 mt-4 border-y border-line/80 bg-canvas/95 backdrop-blur-md md:top-[72px]">
          <div className="mx-auto flex max-w-[1240px] items-center gap-2 overflow-x-auto px-4 py-2.5 no-scrollbar md:px-6 lg:px-8">
            {sectionTabs.map((tab) => {
              const isActive = activeSectionId === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    chipRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => scrollToSection(tab.id)}
                  className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-bold transition-colors cursor-pointer ${
                    isActive
                      ? "bg-forest text-on-forest shadow-xs"
                      : "bg-surface text-ink-muted border border-line hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ReorderBanner />

      <div className="mx-auto mt-6 max-w-[1240px] space-y-12 px-4 md:px-6 lg:px-8">
        {visibleCount === 0 ? (
          <div className="rounded-[24px] border border-line bg-surface px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <h2 className="font-display text-2xl font-bold text-ink">{en.menu.noResultsTitle}</h2>
            <p className="mt-2 text-sm text-ink-muted">{en.menu.noResultsBody}</p>
            <Button variant="primary" className="mt-6" onClick={clearAllFilters}>
              {en.menu.clearFilters}
            </Button>
          </div>
        ) : (
          <>
            {filteredPopular.length > 0 && (
              <section
                id="popular"
                ref={(el) => {
                  sectionRefs.current["popular"] = el;
                }}
                className="scroll-mt-[148px]"
              >
                <div className="mb-4">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                    {en.home.popularHeading}
                  </h2>
                  <p className="text-sm text-ink-muted">{en.home.popularSubheading}</p>
                </div>

                <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-5">
                  {filteredPopular.map((item) => (
                    <DishCard
                      key={`pop-${item.id}`}
                      item={item}
                      layout="horizontal"
                      onOpenSheet={handleOpenItem}
                    />
                  ))}
                </div>
              </section>
            )}

            {filteredCategories.map((cat) => (
              <section
                key={cat.id}
                id={cat.slug}
                ref={(el) => {
                  sectionRefs.current[cat.slug] = el;
                }}
                className="scroll-mt-[148px] space-y-4"
              >
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-ink">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="text-sm text-ink-muted">{cat.description}</p>
                  )}
                </div>

                {cat.slug === "swallow-and-soups" && <SwallowExplainer />}

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {cat.items.map((item) => (
                    <DishCard
                      key={item.id}
                      item={item}
                      onOpenSheet={handleOpenItem}
                    />
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>

      <DishSheet
        item={sheetItem}
        editingCartItem={editingCartItem}
        onClose={handleCloseSheet}
        onAdd={addItem}
        onUpdate={updateItemLine}
      />

      <AllergenLegendSheet open={allergensOpen} onClose={() => setAllergensOpen(false)} />
    </div>
  );
}
