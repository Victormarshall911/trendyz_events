/**
 * Pure money, option validation, merge-key, and cart reconciliation helpers.
 * All monetary inputs/outputs are integer EUR cents.
 */
import type { MenuItemDto, MenuOptionGroupDto } from "./menu-types";

const EUR_FORMATTER = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEur(cents: number): string {
  return EUR_FORMATTER.format(cents / 100);
}

export function formatPriceDelta(deltaCents: number): string {
  if (deltaCents === 0) return "Included";
  return deltaCents > 0 ? `+${formatEur(deltaCents)}` : `-${formatEur(Math.abs(deltaCents))}`;
}

export function computeItemUnitCents(basePriceCents: number, optionDeltaCents: number[]): number {
  const extras = optionDeltaCents.reduce((sum, delta) => sum + delta, 0);
  return Math.max(0, basePriceCents + extras);
}

export function computeLineTotalCents(unitCents: number, quantity: number): number {
  if (quantity <= 0) return 0;
  return unitCents * quantity;
}

/** Spanish restaurant food VAT is 10% included in menu prices. */
export function computeIncludedVatCents(grossCents: number, rate = 0.1): number {
  if (grossCents <= 0) return 0;
  return grossCents - Math.round(grossCents / (1 + rate));
}

export function resolveEffectiveFulfillment(
  fulfillmentType: "DELIVERY" | "PICKUP",
  deliveryEnabled: boolean
): "DELIVERY" | "PICKUP" {
  return deliveryEnabled ? fulfillmentType : "PICKUP";
}

export function computeOrderTotals(params: {
  subtotalCents: number;
  deliveryFeeCents: number;
  fulfillmentType: "DELIVERY" | "PICKUP";
  deliveryEnabled?: boolean;
}) {
  const effectiveType = resolveEffectiveFulfillment(
    params.fulfillmentType,
    params.deliveryEnabled ?? true
  );
  const fee =
    effectiveType === "DELIVERY" && params.subtotalCents > 0
      ? Math.max(0, params.deliveryFeeCents)
      : 0;
  const totalCents = Math.max(0, params.subtotalCents + fee);
  const vatIncludedCents = computeIncludedVatCents(totalCents);
  return {
    effectiveFulfillmentType: effectiveType,
    subtotalCents: params.subtotalCents,
    deliveryFeeCents: fee,
    vatIncludedCents,
    totalCents,
  };
}

/** Deterministic cart merge key: identical dish + option IDs + trimmed note merge together. */
export function buildCartLineMergeKey(params: {
  menuItemId: string;
  selectedOptionIds: string[];
  customerNote?: string | null;
}): string {
  const sortedOpts = [...params.selectedOptionIds].sort().join(",");
  const normalizedNote = (params.customerNote ?? "").trim().toLowerCase();
  return `${params.menuItemId}::${sortedOpts}::${normalizedNote}`;
}

export interface OptionValidationError {
  groupId: string;
  message: string;
}

/** Validate selected option IDs per option group (required, single vs multiple, min/max). */
export function validateOptionSelections(
  groups: MenuOptionGroupDto[],
  selectedByGroup: Record<string, string[]>
): OptionValidationError[] {
  const errors: OptionValidationError[] = [];

  for (const group of groups) {
    const validIds = new Set(group.options.filter((o) => o.isAvailable).map((o) => o.id));
    const chosen = (selectedByGroup[group.id] ?? []).filter((id) => validIds.has(id));
    const minNeeded = group.isRequired ? Math.max(1, group.minSelect) : group.minSelect;
    const maxAllowed = group.type === "SINGLE" ? 1 : group.maxSelect;

    if (chosen.length < minNeeded) {
      errors.push({
        groupId: group.id,
        message: group.isSwallowGroup
          ? "Choose your swallow to continue"
          : `Please choose an option for ${group.name}`,
      });
      continue;
    }

    if (chosen.length > maxAllowed) {
      errors.push({
        groupId: group.id,
        message: `Choose up to ${maxAllowed} options for ${group.name}`,
      });
    }
  }

  return errors;
}

export interface CartLineForReconcile {
  lineId: string;
  menuItemId: string;
  name: string;
  basePriceCents: number;
  quantity: number;
  selectedOptions: Array<{
    groupId: string;
    groupName: string;
    optionId: string;
    optionName: string;
    priceDeltaCents: number;
  }>;
  customerNote?: string;
}

export type CartLineIssue = "NONE" | "REMOVED" | "SOLD_OUT" | "PRICE_UPDATED";

export interface ReconciledCartLine {
  lineId: string;
  issue: CartLineIssue;
  storedUnitCents: number;
  liveUnitCents: number;
  liveLineTotalCents: number;
  liveBasePriceCents: number;
  liveOptions: CartLineForReconcile["selectedOptions"];
}

export function reconcileCartWithMenu(
  lines: CartLineForReconcile[],
  menuItems: MenuItemDto[]
): {
  lines: ReconciledCartLine[];
  subtotalCents: number;
  totalCount: number;
  hasBlockingIssues: boolean;
} {
  const menuById = new Map(menuItems.map((m) => [m.id, m]));
  const reconciled: ReconciledCartLine[] = [];
  let subtotalCents = 0;
  let totalCount = 0;
  let hasBlockingIssues = false;

  for (const line of lines) {
    const storedUnitCents = computeItemUnitCents(
      line.basePriceCents,
      line.selectedOptions.map((o) => o.priceDeltaCents)
    );
    const liveItem = menuById.get(line.menuItemId);

    if (!liveItem) {
      hasBlockingIssues = true;
      reconciled.push({
        lineId: line.lineId,
        issue: "REMOVED",
        storedUnitCents,
        liveUnitCents: storedUnitCents,
        liveLineTotalCents: storedUnitCents * line.quantity,
        liveBasePriceCents: line.basePriceCents,
        liveOptions: line.selectedOptions,
      });
      totalCount += line.quantity;
      subtotalCents += storedUnitCents * line.quantity;
      continue;
    }

    const liveOptionMap = new Map(
      liveItem.optionGroups.flatMap((g) =>
        g.options.map((o) => [o.id, { group: g, option: o }])
      )
    );

    let optionMissing = false;
    const liveOptions = line.selectedOptions.map((sel) => {
      const found = liveOptionMap.get(sel.optionId);
      if (!found || !found.option.isAvailable) {
        optionMissing = true;
        return sel;
      }
      return {
        groupId: found.group.id,
        groupName: found.group.name,
        optionId: found.option.id,
        optionName: found.option.name,
        priceDeltaCents: found.option.priceDeltaCents,
      };
    });

    const liveUnitCents = computeItemUnitCents(
      liveItem.priceCents,
      liveOptions.map((o) => o.priceDeltaCents)
    );

    let issue: CartLineIssue = "NONE";
    if (!liveItem.isAvailable || optionMissing) {
      issue = "SOLD_OUT";
      hasBlockingIssues = true;
    } else if (liveUnitCents !== storedUnitCents) {
      issue = "PRICE_UPDATED";
      hasBlockingIssues = true;
    }

    const lineTotal = computeLineTotalCents(liveUnitCents, line.quantity);
    totalCount += line.quantity;
    subtotalCents += lineTotal;

    reconciled.push({
      lineId: line.lineId,
      issue,
      storedUnitCents,
      liveUnitCents,
      liveLineTotalCents: lineTotal,
      liveBasePriceCents: liveItem.priceCents,
      liveOptions,
    });
  }

  return { lines: reconciled, subtotalCents, totalCount, hasBlockingIssues };
}
