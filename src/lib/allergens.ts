export type EuAllergenId =
  | "gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "peanuts"
  | "soybeans"
  | "milk"
  | "tree_nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs";

export interface AllergenInfo {
  id: EuAllergenId;
  shortLabel: string;
  label: string;
  description: string;
}

export const EU_ALLERGENS: AllergenInfo[] = [
  { id: "gluten", shortLabel: "Gluten", label: "Cereals containing gluten", description: "Wheat, rye, barley, oats" },
  { id: "crustaceans", shortLabel: "Crustaceans", label: "Crustaceans", description: "Prawns, crayfish, crab" },
  { id: "eggs", shortLabel: "Eggs", label: "Eggs", description: "Whole eggs or egg products" },
  { id: "fish", shortLabel: "Fish", label: "Fish", description: "Fresh, smoked, or stockfish" },
  { id: "peanuts", shortLabel: "Peanuts", label: "Peanuts", description: "Groundnuts and peanut oil" },
  { id: "soybeans", shortLabel: "Soy", label: "Soybeans", description: "Soy sauce and soy seasoning" },
  { id: "milk", shortLabel: "Milk", label: "Milk", description: "Dairy milk, butter, cream" },
  { id: "tree_nuts", shortLabel: "Nuts", label: "Tree nuts", description: "Almonds, cashews, walnuts, etc." },
  { id: "celery", shortLabel: "Celery", label: "Celery", description: "Celery stalks, leaves, or spice" },
  { id: "mustard", shortLabel: "Mustard", label: "Mustard", description: "Mustard seeds or sauce" },
  { id: "sesame", shortLabel: "Sesame", label: "Sesame seeds", description: "Whole seeds or sesame oil" },
  { id: "sulphites", shortLabel: "Sulphites", label: "Sulphur dioxide & sulphites", description: "> 10 mg/kg or 10 mg/L" },
  { id: "lupin", shortLabel: "Lupin", label: "Lupin", description: "Lupin flour or seeds" },
  { id: "molluscs", shortLabel: "Molluscs", label: "Molluscs", description: "Snails, squid, mussels" },
];

const ALLERGEN_MAP = new Map<string, AllergenInfo>(EU_ALLERGENS.map((a) => [a.id, a]));

export function getAllergenInfo(id: string): AllergenInfo | undefined {
  return ALLERGEN_MAP.get(id);
}

export function parseJsonStringArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

