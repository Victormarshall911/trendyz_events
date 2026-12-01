export interface MenuOptionDto {
  id: string;
  name: string;
  description: string | null;
  priceDeltaCents: number;
  isDefault: boolean;
  isAvailable: boolean;
  sortOrder: number;
}

export interface MenuOptionGroupDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  type: "SINGLE" | "MULTIPLE";
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  isSwallowGroup: boolean;
  options: MenuOptionDto[];
}

export interface MenuItemDto {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  isSwallowMeal: boolean;
  allergens: string[];
  allergensUnverified: boolean;
  dietaryTags: string[];
  spiceLevel: "NONE" | "MILD" | "MEDIUM" | "HOT";
  optionGroups: MenuOptionGroupDto[];
}

export interface MenuCategoryDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  items: MenuItemDto[];
}

export interface MenuPayloadDto {
  categories: MenuCategoryDto[];
  deliveryEnabled: boolean;
  orderingEnabled: boolean;
  pauseMessage: string | null;
  defaultZone: {
    name: string;
    feeCents: number;
    minOrderCents: number;
    estimatedMinutes: number;
  } | null;
}

