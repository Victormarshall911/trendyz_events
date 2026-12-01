import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const PALMA_POSTCODES = Array.from({ length: 15 }, (_, i) =>
  String(7001 + i).padStart(5, "0")
); // 07001 .. 07015

async function main() {
  // 1. Settings (singleton)
  await prisma.settings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      restaurantName: "TRENDYZ EVENTS N KITCHEN",
      phone: "+34 631 611 759",
      email: "orders@placeholder.trendyzevents.example",
      address: "Passatge Pico del Veleta 8, 07008 Palma de Mallorca, Illes Balears, Spain",
      prepTimeMinutes: 25,
      deliveryExtraMinutes: 20,
      deliveryCutoffMinutes: 30,
      pickupCutoffMinutes: 30,
      deliveryEnabled: true,
      orderingEnabled: true,
      pauseMessage: null,
    },
  });

  // 2. Opening hours (confirmed: every day 11:00 to 00:00 midnight)
  for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek++) {
    await prisma.openingHours.upsert({
      where: {
        dayOfWeek_rangeIndex: { dayOfWeek, rangeIndex: 0 },
      },
      update: {},
      create: {
        dayOfWeek,
        rangeIndex: 0,
        openTime: "11:00",
        closeTime: "00:00",
        isClosed: false,
      },
    });
  }

  // 3. Delivery zones (Palma 07001-07015 placeholder)
  const existingZone = await prisma.deliveryZone.findFirst({
    where: { name: "Palma Central (07001–07015)" },
  });
  if (!existingZone) {
    await prisma.deliveryZone.create({
      data: {
        name: "Palma Central (07001–07015)",
        postcodes: JSON.stringify(PALMA_POSTCODES),
        feeCents: 250,
        minOrderCents: 1500,
        estimatedMinutes: 40,
        isActive: true,
        sortOrder: 0,
      },
    });
  }

  // 4. Option Groups & Options
  const swallowGroup = await prisma.optionGroup.upsert({
    where: { slug: "choose-your-swallow" },
    update: {},
    create: {
      slug: "choose-your-swallow",
      name: "Choose your swallow",
      description: "Pick one warm dough to pair with your soup.",
      type: "SINGLE",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      isSwallowGroup: true,
      sortOrder: 1,
      options: {
        create: [
          {
            name: "Eba",
            description: "Cassava (garri) — firm and slightly tangy",
            priceDeltaCents: 0,
            isDefault: false,
            sortOrder: 1,
          },
          {
            name: "Semo",
            description: "Semolina — light, soft, and smooth",
            priceDeltaCents: 0,
            sortOrder: 2,
          },
          {
            name: "Fufu",
            description: "Fermented cassava — ultra soft and mild",
            priceDeltaCents: 0,
            sortOrder: 3,
          },
          {
            name: "Pounded Yam",
            description: "Smooth, stretchy, and rich classic yam",
            priceDeltaCents: 150,
            sortOrder: 4,
          },
          {
            name: "Amala",
            description: "Yam flour — dark, silky, and earthy",
            priceDeltaCents: 150,
            sortOrder: 5,
          },
        ],
      },
    },
  });

  const proteinGroup = await prisma.optionGroup.upsert({
    where: { slug: "choose-your-protein" },
    update: {},
    create: {
      slug: "choose-your-protein",
      name: "Choose your protein",
      description: "Optional add-on protein (confirm per-dish proteins with kitchen).",
      type: "SINGLE",
      isRequired: false,
      minSelect: 0,
      maxSelect: 1,
      sortOrder: 2,
      options: {
        create: [
          { name: "Chicken", priceDeltaCents: 200, sortOrder: 1 },
          { name: "Beef", priceDeltaCents: 250, sortOrder: 2 },
          { name: "Fish", priceDeltaCents: 300, sortOrder: 3 },
          { name: "Goat Meat", priceDeltaCents: 350, sortOrder: 4 },
          { name: "Assorted Meat", priceDeltaCents: 350, sortOrder: 5 },
        ],
      },
    },
  });

  const spiceGroup = await prisma.optionGroup.upsert({
    where: { slug: "spice-level" },
    update: {},
    create: {
      slug: "spice-level",
      name: "Spice level",
      description: "Tell the kitchen how much heat you want.",
      type: "SINGLE",
      isRequired: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 3,
      options: {
        create: [
          { name: "Mild", priceDeltaCents: 0, sortOrder: 1 },
          { name: "Medium", priceDeltaCents: 0, isDefault: true, sortOrder: 2 },
          { name: "Hot", priceDeltaCents: 0, sortOrder: 3 },
        ],
      },
    },
  });

  const extrasGroup = await prisma.optionGroup.upsert({
    where: { slug: "extras" },
    update: {},
    create: {
      slug: "extras",
      name: "Extras",
      description: "Add sides or extra portions to your plate.",
      type: "MULTIPLE",
      isRequired: false,
      minSelect: 0,
      maxSelect: 4,
      sortOrder: 4,
      options: {
        create: [
          { name: "Fried Plantain", priceDeltaCents: 300, sortOrder: 1 },
          { name: "Extra Stew", priceDeltaCents: 200, sortOrder: 2 },
          { name: "Extra Swallow", priceDeltaCents: 250, sortOrder: 3 },
          { name: "Extra Protein", priceDeltaCents: 350, sortOrder: 4 },
        ],
      },
    },
  });

  // 5. Categories
  const categoryDefs = [
    { slug: "rice-dishes", name: "Rice Dishes", description: "Party Jollof, fried rice & steamed rice with stew", sortOrder: 1 },
    { slug: "plantain-and-fish", name: "Plantain & Fish", description: "Sweet ripe plantain and crispy or sauced fish", sortOrder: 2 },
    { slug: "beans-and-breakfast", name: "Beans & Breakfast", description: "Nigerian comfort classics all day", sortOrder: 3 },
    { slug: "noodles", name: "Noodles", description: "Wok-tossed Nigerian-style Indomie", sortOrder: 4 },
    { slug: "swallow-and-soups", name: "Swallow & Soups", description: "Slow-simmered soups served with your choice of swallow", sortOrder: 5 },
    { slug: "pepper-soup", name: "Pepper Soup", description: "Hot, aromatic spiced broth with white yam", sortOrder: 6 },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categoryDefs) {
    const upserted = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
    categories[cat.slug] = upserted.id;
  }

  // 6. Menu Items (placeholder EUR prices >= 1000 cents, allergens flagged unverified)
  interface SeedDish {
    slug: string;
    categorySlug: string;
    name: string;
    description: string;
    priceCents: number;
    imageUrl: string | null;
    isFeatured?: boolean;
    isPopular?: boolean;
    isSwallowMeal?: boolean;
    allergens: string[];
    dietaryTags: string[];
    spiceLevel: "NONE" | "MILD" | "MEDIUM" | "HOT";
    sortOrder: number;
    groupIds: string[];
  }

  const dishes: SeedDish[] = [
    // RICE DISHES
    {
      slug: "jollof-rice",
      categorySlug: "rice-dishes",
      name: "Jollof Rice",
      description:
        "West Africa's famous party rice, slow-cooked in a rich tomato and pepper sauce with a smoky finish.",
      priceCents: 1150,
      imageUrl: "/images/dish-jollof.jpg",
      isFeatured: true,
      isPopular: true,
      allergens: ["celery"],
      dietaryTags: ["vegetarian", "fish-free", "spicy"],
      spiceLevel: "MEDIUM",
      sortOrder: 1,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "white-rice-and-stew",
      categorySlug: "rice-dishes",
      name: "White Rice and Stew",
      description:
        "Fluffy steamed rice served with a deep red stew of tomatoes, peppers, and onions.",
      priceCents: 1050,
      imageUrl: null, // Intentionally null to showcase illustrated no-photo fallback
      allergens: [],
      dietaryTags: ["vegetarian", "fish-free"],
      spiceLevel: "MILD",
      sortOrder: 2,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "fried-rice",
      categorySlug: "rice-dishes",
      name: "Fried Rice",
      description:
        "Rice stir-fried with mixed vegetables and savory seasoning, colourful and full of flavour.",
      priceCents: 1150,
      imageUrl: "/images/dish-fried-rice.jpg",
      allergens: ["soybeans", "celery"],
      dietaryTags: ["vegetarian", "fish-free"],
      spiceLevel: "MILD",
      sortOrder: 3,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },

    // PLANTAIN AND FISH
    {
      slug: "plantain-porridge",
      categorySlug: "plantain-and-fish",
      name: "Plantain Porridge",
      description:
        "Ripe plantain simmered in a spiced palm-oil sauce until soft and comforting.",
      priceCents: 1150,
      imageUrl: "/images/dish-plantain-porridge.jpg",
      isPopular: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: ["spicy"],
      spiceLevel: "MEDIUM",
      sortOrder: 1,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "sauced-fish",
      categorySlug: "plantain-and-fish",
      name: "Sauced Fish",
      description:
        "Fish cooked in a spicy tomato and pepper sauce, hearty and full of flavour.",
      priceCents: 1350,
      imageUrl: "/images/dish-sauced-fish.jpg",
      allergens: ["fish"],
      dietaryTags: ["spicy"],
      spiceLevel: "MEDIUM",
      sortOrder: 2,
      groupIds: [spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "golden-fish-and-plantain",
      categorySlug: "plantain-and-fish",
      name: "Golden Fish and Plantain",
      description:
        "Crispy golden fried fish served with sweet fried plantain.",
      priceCents: 1350,
      imageUrl: "/images/dish-golden-fish.jpg",
      isFeatured: true,
      isPopular: true,
      allergens: ["fish", "gluten"],
      dietaryTags: [],
      spiceLevel: "MILD",
      sortOrder: 3,
      groupIds: [spiceGroup.id, extrasGroup.id],
    },

    // BEANS AND BREAKFAST
    {
      slug: "beans-and-plantain-sauce",
      categorySlug: "beans-and-breakfast",
      name: "Beans and Plantain Sauce",
      description:
        "Soft stewed beans served with sweet plantain in a savory pepper sauce.",
      priceCents: 1100,
      imageUrl: "/images/dish-beans-plantain.jpg",
      allergens: [],
      dietaryTags: ["vegetarian", "fish-free"],
      spiceLevel: "MILD",
      sortOrder: 1,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "pap-and-akara",
      categorySlug: "beans-and-breakfast",
      name: "Pap and Akara",
      description:
        "Smooth fermented corn pap served with akara, crispy fried bean fritters. A classic Nigerian breakfast.",
      priceCents: 1000,
      imageUrl: "/images/dish-pap-akara.jpg",
      allergens: [],
      dietaryTags: ["vegetarian", "fish-free"],
      spiceLevel: "NONE",
      sortOrder: 2,
      groupIds: [extrasGroup.id],
    },
    {
      slug: "moimoi-and-quaker-oats",
      categorySlug: "beans-and-breakfast",
      name: "Moimoi and Quaker Oats",
      description:
        "Steamed bean pudding (moimoi) served with warm oats. A light, protein-rich meal.",
      priceCents: 1050,
      imageUrl: "/images/dish-moimoi-oats.jpg",
      allergens: ["eggs", "fish", "gluten"],
      dietaryTags: [],
      spiceLevel: "NONE",
      sortOrder: 3,
      groupIds: [extrasGroup.id],
    },

    // NOODLES
    {
      slug: "indomie-vegetable",
      categorySlug: "noodles",
      name: "Indomie Vegetable",
      description:
        "Nigeria's favourite instant noodles, stir-fried with fresh vegetables and seasoning.",
      priceCents: 1000,
      imageUrl: "/images/dish-indomie.jpg",
      allergens: ["gluten", "soybeans", "eggs"],
      dietaryTags: ["fish-free"],
      spiceLevel: "MILD",
      sortOrder: 1,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },

    // SWALLOW AND SOUPS
    {
      slug: "egusi-soup",
      categorySlug: "swallow-and-soups",
      name: "Egusi Soup",
      description:
        "Rich soup of ground melon seeds with leafy greens and palm oil, hearty and nutty.",
      priceCents: 1350,
      imageUrl: "/images/dish-egusi.jpg",
      isFeatured: true,
      isPopular: true,
      isSwallowMeal: true,
      allergens: ["crustaceans", "fish"],
      dietaryTags: ["spicy"],
      spiceLevel: "MEDIUM",
      sortOrder: 1,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "okra-soup",
      categorySlug: "swallow-and-soups",
      name: "Okra Soup",
      description:
        "A silky, slightly slippery soup of fresh okra, a Nigerian comfort favourite.",
      priceCents: 1300,
      imageUrl: "/images/dish-okra.jpg",
      isSwallowMeal: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: [],
      spiceLevel: "MILD",
      sortOrder: 2,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "oha-soup",
      categorySlug: "swallow-and-soups",
      name: "Oha Soup",
      description:
        "A traditional soup of oha leaves, thickened with cocoyam, with a unique earthy taste.",
      priceCents: 1350,
      imageUrl: "/images/dish-oha.jpg",
      isSwallowMeal: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: [],
      spiceLevel: "MILD",
      sortOrder: 3,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "vegetable-soup",
      categorySlug: "swallow-and-soups",
      name: "Vegetable Soup",
      description:
        "Leafy greens cooked in palm oil with peppers and spices, fresh and satisfying.",
      priceCents: 1300,
      imageUrl: "/images/dish-vegetable-soup.jpg",
      isSwallowMeal: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: [],
      spiceLevel: "MILD",
      sortOrder: 4,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "bitterleaf-soup",
      categorySlug: "swallow-and-soups",
      name: "Bitterleaf Soup",
      description:
        "A bold soup with bitterleaf, for those who love strong flavours.",
      priceCents: 1350,
      imageUrl: null, // Intentionally null to showcase illustrated no-photo fallback
      isSwallowMeal: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: ["spicy"],
      spiceLevel: "MEDIUM",
      sortOrder: 5,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
    {
      slug: "uziza-soup",
      categorySlug: "swallow-and-soups",
      name: "Uziza Soup",
      description:
        "A peppery, aromatic soup made with uziza leaves and seeds.",
      priceCents: 1350,
      imageUrl: "/images/dish-uziza.jpg",
      isSwallowMeal: true,
      allergens: ["fish", "crustaceans"],
      dietaryTags: ["spicy"],
      spiceLevel: "HOT",
      sortOrder: 6,
      groupIds: [swallowGroup.id, proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },

    // PEPPER SOUP
    {
      slug: "pepper-soup-and-white-yam",
      categorySlug: "pepper-soup",
      name: "Pepper Soup and White Yam",
      description:
        "A hot, aromatic broth with traditional spices, served with boiled white yam. Perfect for cold nights and for anyone needing warming up.",
      priceCents: 1350,
      imageUrl: "/images/dish-pepper-soup.jpg",
      isFeatured: true,
      isPopular: true,
      allergens: ["celery", "fish"],
      dietaryTags: ["spicy"],
      spiceLevel: "HOT",
      sortOrder: 1,
      groupIds: [proteinGroup.id, spiceGroup.id, extrasGroup.id],
    },
  ];

  for (const dish of dishes) {
    const upsertedItem = await prisma.menuItem.upsert({
      where: { slug: dish.slug },
      update: {},
      create: {
        categoryId: categories[dish.categorySlug],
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

    for (let i = 0; i < dish.groupIds.length; i++) {
      await prisma.menuItemOptionGroup.upsert({
        where: {
          menuItemId_optionGroupId: {
            menuItemId: upsertedItem.id,
            optionGroupId: dish.groupIds[i],
          },
        },
        update: { sortOrder: i },
        create: {
          menuItemId: upsertedItem.id,
          optionGroupId: dish.groupIds[i],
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

