import { prisma, resolveDatabaseConnection } from "@/lib/db";
import { parseJsonStringArray } from "@/lib/allergens";
import { buildDefaultMenuPayload } from "@/lib/default-catalog";
import type { MenuCategoryDto, MenuItemDto, MenuPayloadDto } from "@/lib/menu-types";

export async function getFullMenuPayload(): Promise<MenuPayloadDto> {
  const [settings, zone, rawCategories] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "default" } }),
    prisma.deliveryZone.findFirst({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          orderBy: { sortOrder: "asc" },
          include: {
            optionGroups: {
              orderBy: { sortOrder: "asc" },
              include: {
                optionGroup: {
                  include: {
                    options: {
                      orderBy: { sortOrder: "asc" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const categories: MenuCategoryDto[] = rawCategories.map((cat) => {
    const items: MenuItemDto[] = cat.items.map((item) => ({
      id: item.id,
      slug: item.slug,
      categoryId: cat.id,
      categorySlug: cat.slug,
      categoryName: cat.name,
      name: item.name,
      description: item.description,
      priceCents: item.priceCents,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      isPopular: item.isPopular,
      isSwallowMeal: item.isSwallowMeal,
      allergens: parseJsonStringArray(item.allergens),
      allergensUnverified: item.allergensUnverified,
      dietaryTags: parseJsonStringArray(item.dietaryTags),
      spiceLevel: item.spiceLevel as MenuItemDto["spiceLevel"],
      optionGroups: item.optionGroups.map((link) => ({
        id: link.optionGroup.id,
        slug: link.optionGroup.slug,
        name: link.optionGroup.name,
        description: link.optionGroup.description,
        type: link.optionGroup.type === "MULTIPLE" ? "MULTIPLE" : "SINGLE",
        isRequired: link.optionGroup.isRequired,
        minSelect: link.optionGroup.minSelect,
        maxSelect: link.optionGroup.maxSelect,
        isSwallowGroup: link.optionGroup.isSwallowGroup,
        options: link.optionGroup.options.map((opt) => ({
          id: opt.id,
          name: opt.name,
          description: opt.description,
          priceDeltaCents: opt.priceDeltaCents,
          isDefault: opt.isDefault,
          isAvailable: opt.isAvailable,
          sortOrder: opt.sortOrder,
        })),
      })),
    }));

    return {
      id: cat.id,
      slug: cat.slug,
      name: cat.name,
      description: cat.description,
      items,
    };
  });

  return {
    categories,
    deliveryEnabled: settings?.deliveryEnabled ?? true,
    orderingEnabled: settings?.orderingEnabled ?? true,
    pauseMessage: settings?.pauseMessage ?? null,
    defaultZone: zone
      ? {
          name: zone.name,
          feeCents: zone.feeCents,
          minOrderCents: zone.minOrderCents,
          estimatedMinutes: zone.estimatedMinutes,
        }
      : null,
  };
}

export async function getFullMenuPayloadSafe(): Promise<MenuPayloadDto> {
  if (!resolveDatabaseConnection().url) {
    return buildDefaultMenuPayload();
  }
  try {
    return await getFullMenuPayload();
  } catch (err) {
    console.warn("Falling back to default menu catalog (DB query failed):", err);
    return buildDefaultMenuPayload();
  }
}

