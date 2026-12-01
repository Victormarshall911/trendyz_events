import React from "react";
import { getLiveStoreDataSafe } from "@/lib/store-status";
import { getFullMenuPayloadSafe } from "@/lib/menu-data";
import { AdireDivider } from "@/components/brand/AdireDivider";
import { HeroSection } from "@/components/home/HeroSection";
import { ReorderBanner } from "@/components/home/ReorderBanner";
import { PopularCarousel } from "@/components/home/PopularCarousel";
import { HowItWorksStrip } from "@/components/home/HowItWorksStrip";
import { DeliveryPickupStrip } from "@/components/home/DeliveryPickupStrip";
import { StorySection } from "@/components/home/StorySection";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ status, settings, zones }, menuPayload] = await Promise.all([
    getLiveStoreDataSafe(),
    getFullMenuPayloadSafe(),
  ]);

  const popularDishes = menuPayload.categories
    .flatMap((c) => c.items)
    .filter((item) => item.isPopular && item.isAvailable)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));

  const primaryZone = zones[0];

  return (
    <div>
      <HeroSection status={status} deliveryEnabled={settings.deliveryEnabled} />
      <AdireDivider className="mx-auto mt-6 max-w-[1240px] md:mt-10" />
      <ReorderBanner />
      <PopularCarousel dishes={popularDishes} />
      <HowItWorksStrip />
      <DeliveryPickupStrip
        deliveryEnabled={settings.deliveryEnabled}
        zoneName={primaryZone?.name ?? "Palma Central (07001–07015)"}
        feeCents={primaryZone?.feeCents ?? 250}
        minOrderCents={primaryZone?.minOrderCents ?? 1500}
      />
      <StorySection />
    </div>
  );
}
