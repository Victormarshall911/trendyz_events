import React from "react";
import {
  Wheat,
  Shell,
  Egg,
  Fish,
  Nut,
  Bean,
  Milk,
  TreeDeciduous,
  Sprout,
  Flame,
  CircleDot,
  FlaskConical,
  Leaf,
  Waves,
} from "lucide-react";
import { getAllergenInfo, type EuAllergenId } from "@/lib/allergens";

const ICON_MAP: Record<EuAllergenId, React.ComponentType<{ className?: string }>> = {
  gluten: Wheat,
  crustaceans: Shell,
  eggs: Egg,
  fish: Fish,
  peanuts: Nut,
  soybeans: Bean,
  milk: Milk,
  tree_nuts: TreeDeciduous,
  celery: Sprout,
  mustard: Flame,
  sesame: CircleDot,
  sulphites: FlaskConical,
  lupin: Leaf,
  molluscs: Waves,
};

export function AllergenIcon({
  id,
  showLabel = false,
  className = "",
}: {
  id: string;
  showLabel?: boolean;
  className?: string;
}) {
  const info = getAllergenInfo(id);
  if (!info) return null;
  const Icon = ICON_MAP[info.id];

  return (
    <span
      title={`${info.label}: ${info.description}`}
      className={`inline-flex items-center gap-1 rounded-full border border-line bg-subtle px-2 py-0.5 text-[12px] font-medium text-ink ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden="true" />
      <span>{showLabel ? info.shortLabel : info.shortLabel}</span>
    </span>
  );
}

