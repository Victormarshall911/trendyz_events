"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { AllergenIcon } from "@/components/brand/AllergenIcon";
import { EU_ALLERGENS } from "@/lib/allergens";
import { en } from "@/i18n/en";

export function AllergenLegendSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <BottomSheet open={open} onClose={onClose} title={en.menu.allergenLegendTitle}>
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-2xl border border-status-closed/30 bg-status-closed-bg p-3.5 text-sm text-status-closed">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="font-medium leading-snug">{en.menu.allergenNote}</p>
        </div>

        <ul className="grid gap-2.5 sm:grid-cols-2">
          {EU_ALLERGENS.map((allergen) => (
            <li
              key={allergen.id}
              className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3"
            >
              <AllergenIcon id={allergen.id} className="mt-0.5 shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-ink">{allergen.label}</p>
                <p className="mt-0.5 text-ink-muted">{allergen.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </BottomSheet>
  );
}

