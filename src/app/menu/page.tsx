import React, { Suspense } from "react";
import type { Metadata } from "next";
import { getFullMenuPayloadSafe } from "@/lib/menu-data";
import { MenuCatalogClient } from "@/components/menu/MenuCatalogClient";
import { MenuSkeleton } from "@/components/menu/MenuSkeleton";
import { ServiceUnavailableBanner } from "@/components/layout/ServiceUnavailableBanner";
import { en } from "@/i18n/en";

export const metadata: Metadata = {
  title: en.menu.title,
  description:
    "Browse Jollof rice, Nigerian soups & swallow, fried plantain, and pepper soup from TRENDYZ EVENTS N KITCHEN in Palma de Mallorca.",
};

export const dynamic = "force-dynamic";

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ dish?: string; editLine?: string; emptyCart?: string }>;
}) {
  const [payload, params] = await Promise.all([getFullMenuPayloadSafe(), searchParams]);

  return (
    <>
      {!payload.dbReady && <ServiceUnavailableBanner />}
      <Suspense fallback={<MenuSkeleton />}>
        <MenuCatalogClient
          initialData={payload}
          initialDishSlug={params.dish}
          initialEditLineId={params.editLine}
          initialEmptyCartNotice={params.emptyCart === "1"}
        />
      </Suspense>
    </>
  );
}
