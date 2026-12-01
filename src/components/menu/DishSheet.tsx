"use client";

import React, { useMemo, useRef, useState } from "react";
import { Minus, Plus, AlertCircle, Check } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { DishArtwork } from "@/components/brand/DishArtwork";
import { AllergenIcon } from "@/components/brand/AllergenIcon";
import { SwallowExplainer } from "@/components/menu/SwallowExplainer";
import { en } from "@/i18n/en";
import {
  computeItemUnitCents,
  computeLineTotalCents,
  formatEur,
  formatPriceDelta,
  validateOptionSelections,
} from "@/lib/pricing";
import type { MenuItemDto, MenuOptionGroupDto } from "@/lib/menu-types";
import type { CartItem, CartSelectedOption } from "@/store/cart";

export interface DishSheetProps {
  item: MenuItemDto | null;
  editingCartItem?: CartItem | null;
  onClose: () => void;
  onAdd: (payload: Omit<CartItem, "lineId">) => void;
  onUpdate: (lineId: string, payload: Omit<CartItem, "lineId">) => void;
}

const MAX_NOTE_LENGTH = 200;

function computeInitialSelections(
  item: MenuItemDto,
  editingCartItem?: CartItem | null
): Record<string, string[]> {
  const initial: Record<string, string[]> = {};
  if (editingCartItem && editingCartItem.menuItemId === item.id) {
    for (const g of item.optionGroups) {
      initial[g.id] = editingCartItem.selectedOptions
        .filter((sel) => sel.groupId === g.id)
        .map((sel) => sel.optionId);
    }
    return initial;
  }
  for (const g of item.optionGroups) {
    const defaults = g.options
      .filter((o) => o.isDefault && o.isAvailable)
      .map((o) => o.id);
    initial[g.id] = g.type === "SINGLE" ? defaults.slice(0, 1) : defaults;
  }
  return initial;
}

function DishSheetInner({
  item,
  editingCartItem,
  onClose,
  onAdd,
  onUpdate,
}: {
  item: MenuItemDto;
  editingCartItem?: CartItem | null;
  onClose: () => void;
  onAdd: (payload: Omit<CartItem, "lineId">) => void;
  onUpdate: (lineId: string, payload: Omit<CartItem, "lineId">) => void;
}) {
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>(() =>
    computeInitialSelections(item, editingCartItem)
  );
  const [quantity, setQuantity] = useState(() =>
    editingCartItem && editingCartItem.menuItemId === item.id ? editingCartItem.quantity : 1
  );
  const [note, setNote] = useState(() =>
    editingCartItem && editingCartItem.menuItemId === item.id
      ? editingCartItem.customerNote ?? ""
      : ""
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const groupRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const selectedOptions = useMemo<CartSelectedOption[]>(() => {
    const list: CartSelectedOption[] = [];
    for (const group of item.optionGroups) {
      const chosenIds = selectedByGroup[group.id] ?? [];
      for (const opt of group.options) {
        if (chosenIds.includes(opt.id)) {
          list.push({
            groupId: group.id,
            groupName: group.name,
            optionId: opt.id,
            optionName: opt.name,
            priceDeltaCents: opt.priceDeltaCents,
          });
        }
      }
    }
    return list;
  }, [item, selectedByGroup]);

  const unitCents = computeItemUnitCents(
    item.priceCents,
    selectedOptions.map((o) => o.priceDeltaCents)
  );
  const totalCents = computeLineTotalCents(unitCents, quantity);

  const toggleSingleOption = (group: MenuOptionGroupDto, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      if (!group.isRequired && current.includes(optionId)) {
        return { ...prev, [group.id]: [] };
      }
      return { ...prev, [group.id]: [optionId] };
    });
    setErrors((prev) => {
      if (!prev[group.id]) return prev;
      const next = { ...prev };
      delete next[group.id];
      return next;
    });
  };

  const toggleMultipleOption = (group: MenuOptionGroupDto, optionId: string) => {
    setSelectedByGroup((prev) => {
      const current = prev[group.id] ?? [];
      if (current.includes(optionId)) {
        return { ...prev, [group.id]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= group.maxSelect) {
        setErrors((ePrev) => ({
          ...ePrev,
          [group.id]: en.menu.groupMaxError
            .replace("{max}", String(group.maxSelect))
            .replace("{group}", group.name),
        }));
        return prev;
      }
      return { ...prev, [group.id]: [...current, optionId] };
    });
    setErrors((prev) => {
      if (!prev[group.id]) return prev;
      const next = { ...prev };
      delete next[group.id];
      return next;
    });
  };

  const handleSubmit = () => {
    if (!item.isAvailable) return;

    const validationErrors = validateOptionSelections(item.optionGroups, selectedByGroup);
    if (validationErrors.length > 0) {
      const errMap: Record<string, string> = {};
      for (const err of validationErrors) {
        errMap[err.groupId] = err.message;
      }
      setErrors(errMap);
      const firstId = validationErrors[0].groupId;
      groupRefs.current[firstId]?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload: Omit<CartItem, "lineId"> = {
      menuItemId: item.id,
      slug: item.slug,
      name: item.name,
      imageUrl: item.imageUrl,
      basePriceCents: item.priceCents,
      quantity,
      selectedOptions,
      customerNote: note.trim() ? note.trim() : undefined,
    };

    if (editingCartItem) {
      onUpdate(editingCartItem.lineId, payload);
    } else {
      onAdd(payload);
    }
    onClose();
  };

  const hasSwallow =
    item.isSwallowMeal || item.optionGroups.some((g) => g.isSwallowGroup);

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={item.name}
      variant="sheet"
      footer={
        !item.isAvailable ? (
          <Button variant="secondary" size="lg" fullWidth disabled>
            {en.menu.soldOutSheetCta}
          </Button>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="inline-flex shrink-0 items-center rounded-full border border-line-input/60 bg-canvas p-0.5">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-12 w-10 items-center justify-center rounded-full text-ink hover:bg-subtle cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-base font-bold tabular-nums text-ink">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                className="flex h-12 w-10 items-center justify-center rounded-full text-ink hover:bg-subtle cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleSubmit}
              className="!px-4 !text-[15px] whitespace-nowrap sm:!text-base"
            >
              <span className="tabular-nums">
                {editingCartItem ? en.menu.updateItem : en.menu.addToOrder} ·{" "}
                {formatEur(totalCents)}
              </span>
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-5">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[20px]">
          <DishArtwork
            imageUrl={item.imageUrl}
            alt={item.name}
            categorySlug={item.categorySlug}
            dishName={item.name}
            sizes="(max-width: 768px) 100vw, 480px"
            priority
            className={`h-full w-full ${!item.isAvailable ? "grayscale-[50%]" : ""}`}
          />
          {!item.isAvailable && (
            <div className="absolute top-3 left-3">
              <Badge tone="soldout">{en.menu.soldOutBadge}</Badge>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-base leading-relaxed text-ink-muted">{item.description}</p>
            <span className="shrink-0 font-sans text-lg font-extrabold text-ink tabular-nums">
              {formatEur(item.priceCents)}
            </span>
          </div>

          {item.allergens.length > 0 ? (
            <div className="space-y-1.5 rounded-2xl border border-line bg-surface p-3">
              <div className="flex flex-wrap gap-1.5">
                {item.allergens.map((a) => (
                  <AllergenIcon key={a} id={a} showLabel />
                ))}
              </div>
              <p className="text-xs text-ink-muted">{en.menu.allergenNote}</p>
            </div>
          ) : (
            <p className="text-xs text-ink-muted">{en.menu.allergenLegendEmpty}</p>
          )}

          {hasSwallow && <SwallowExplainer />}
        </div>

        {item.optionGroups.map((group) => {
          const chosenIds = selectedByGroup[group.id] ?? [];
          const errorMsg = errors[group.id];
          const isSingle = group.type === "SINGLE";

          return (
            <div
              key={group.id}
              ref={(el) => {
                groupRefs.current[group.id] = el;
              }}
              className={`space-y-2.5 rounded-2xl border p-3.5 ${
                errorMsg ? "border-status-error bg-status-error-bg/40" : "border-line bg-surface"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-ink">{group.name}</h3>
                  {group.description && (
                    <p className="text-xs text-ink-muted">{group.description}</p>
                  )}
                </div>
                <Badge tone={group.isRequired ? "forest" : "neutral"}>
                  {group.isRequired ? en.menu.requiredTag : en.menu.optionalTag}
                </Badge>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="flex items-center gap-1.5 text-sm font-bold text-status-error"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <div
                role={isSingle ? "radiogroup" : "group"}
                aria-label={group.name}
                className="space-y-2"
              >
                {group.options.map((opt) => {
                  const checked = chosenIds.includes(opt.id);
                  const disabledOpt = !opt.isAvailable || !item.isAvailable;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role={isSingle ? "radio" : "checkbox"}
                      aria-checked={checked}
                      disabled={disabledOpt}
                      onClick={() =>
                        isSingle
                          ? toggleSingleOption(group, opt.id)
                          : toggleMultipleOption(group, opt.id)
                      }
                      className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        checked
                          ? "border-forest bg-forest/8"
                          : "border-line bg-canvas/60 hover:bg-subtle"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2 ${
                            isSingle ? "rounded-full" : "rounded-md"
                          } ${
                            checked
                              ? "border-forest bg-forest text-on-forest"
                              : "border-line-input bg-surface"
                          }`}
                        >
                          {checked &&
                            (isSingle ? (
                              <span className="h-2 w-2 rounded-full bg-current" />
                            ) : (
                              <Check className="h-3.5 w-3.5" strokeWidth={3} />
                            ))}
                        </span>
                        <div>
                          <span className="block text-[15px] font-semibold text-ink">
                            {opt.name}
                          </span>
                          {opt.description && (
                            <span className="block text-xs text-ink-muted">{opt.description}</span>
                          )}
                        </div>
                      </div>

                      <span className="shrink-0 text-sm font-bold text-ink tabular-nums">
                        {formatPriceDelta(opt.priceDeltaCents)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="dish-kitchen-note" className="text-sm font-semibold text-ink">
              {en.menu.kitchenNoteLabel}
            </label>
            <span className="text-xs font-medium text-ink-muted tabular-nums">
              {note.length} / {MAX_NOTE_LENGTH}
            </span>
          </div>
          <textarea
            id="dish-kitchen-note"
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            disabled={!item.isAvailable}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={en.menu.kitchenNotePlaceholder}
            className="w-full rounded-2xl border border-line-input bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-muted/75 focus:border-forest disabled:opacity-50"
          />
        </div>
      </div>
    </BottomSheet>
  );
}

export function DishSheet({
  item,
  editingCartItem,
  onClose,
  onAdd,
  onUpdate,
}: DishSheetProps) {
  if (!item) return null;

  return (
    <DishSheetInner
      key={`${item.id}-${editingCartItem?.lineId ?? "new"}`}
      item={item}
      editingCartItem={editingCartItem}
      onClose={onClose}
      onAdd={onAdd}
      onUpdate={onUpdate}
    />
  );
}
