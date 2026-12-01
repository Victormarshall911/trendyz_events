import { PrismaClient } from "@prisma/client";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_DELIVERY_ZONE,
  DEFAULT_DISHES,
  DEFAULT_OPENING_HOURS,
  DEFAULT_OPTION_GROUPS,
  DEFAULT_SETTINGS,
} from "../src/lib/default-catalog";

const prisma = new PrismaClient();

async function main() {
  // 1. Settings (singleton)
  await prisma.settings.upsert({
    where: { id: "default" },
    update: {},
    create: DEFAULT_SETTINGS,
  });

  // 2. Opening hours (confirmed: every day 11:00 to 00:00 midnight)
  for (const h of DEFAULT_OPENING_HOURS) {
    await prisma.openingHours.upsert({
      where: {
        dayOfWeek_rangeIndex: { dayOfWeek: h.dayOfWeek, rangeIndex: h.rangeIndex },
      },
      update: {},
      create: h,
    });
  }

  // 3. Delivery zones (Palma 07001-07015 placeholder)
  const existingZone = await prisma.deliveryZone.findFirst({
    where: { name: DEFAULT_DELIVERY_ZONE.name },
  });
  if (!existingZone) {
    await prisma.deliveryZone.create({
      data: {
        name: DEFAULT_DELIVERY_ZONE.name,
        postcodes: JSON.stringify(DEFAULT_DELIVERY_ZONE.postcodes),
        feeCents: DEFAULT_DELIVERY_ZONE.feeCents,
        minOrderCents: DEFAULT_DELIVERY_ZONE.minOrderCents,
        estimatedMinutes: DEFAULT_DELIVERY_ZONE.estimatedMinutes,
        isActive: DEFAULT_DELIVERY_ZONE.isActive,
        sortOrder: DEFAULT_DELIVERY_ZONE.sortOrder,
      },
    });
  }

  // 4. Option Groups & Options
  const groupIdsBySlug: Record<string, string> = {};
  for (const grp of DEFAULT_OPTION_GROUPS) {
    const upsertedGroup = await prisma.optionGroup.upsert({
      where: { slug: grp.slug },
      update: {},
      create: {
        slug: grp.slug,
        name: grp.name,
        description: grp.description,
        type: grp.type,
        isRequired: grp.isRequired,
        minSelect: grp.minSelect,
        maxSelect: grp.maxSelect,
        isSwallowGroup: Boolean(grp.isSwallowGroup),
        sortOrder: grp.sortOrder,
        options: {
          create: grp.options.map((opt) => ({
            name: opt.name,
            description: opt.description ?? null,
            priceDeltaCents: opt.priceDeltaCents,
            isDefault: Boolean(opt.isDefault),
            sortOrder: opt.sortOrder,
          })),
        },
      },
    });
    groupIdsBySlug[grp.slug] = upsertedGroup.id;
  }

  // 5. Categories
  const categoryIdsBySlug: Record<string, string> = {};
  for (const cat of DEFAULT_CATEGORIES) {
    const upserted = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categoryIdsBySlug[cat.slug] = upserted.id;
  }

  // 6. Menu Items (placeholder EUR prices >= 1000 cents, allergens flagged unverified)
  for (const dish of DEFAULT_DISHES) {
    const upsertedItem = await prisma.menuItem.upsert({
      where: { slug: dish.slug },
      update: {},
      create: {
        categoryId: categoryIdsBySlug[dish.categorySlug],
        slug: dish.slug,
        name: dish.name,
        description: dish.description,
        priceCents: dish.priceCents,
        imageUrl: dish.imageUrl,
        isAvailable: true,
        isFeatured: Boolean(dish.isFeatured),
        isPopular: Boolean(dish.isPopular),
        isSwallowMeal: Boolean(dish.isSwallowMeal),
        allergens: JSON.stringify(dish.allergens),
        allergensUnverified: true,
        dietaryTags: JSON.stringify(dish.dietaryTags),
        spiceLevel: dish.spiceLevel,
        sortOrder: dish.sortOrder,
      },
    });

    for (let i = 0; i < dish.groupSlugs.length; i++) {
      const groupId = groupIdsBySlug[dish.groupSlugs[i]];
      await prisma.menuItemOptionGroup.upsert({
        where: {
          menuItemId_optionGroupId: {
            menuItemId: upsertedItem.id,
            optionGroupId: groupId,
          },
        },
        update: { sortOrder: i },
        create: {
          menuItemId: upsertedItem.id,
          optionGroupId: groupId,
          sortOrder: i,
        },
      });
    }
  }

  console.log("Seeded TRENDYZ EVENTS N KITCHEN database cleanly.");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
