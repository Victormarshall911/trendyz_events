import React from "react";
import { Bike, Store, MapPin, Clock } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { en } from "@/i18n/en";
import { formatEur } from "@/lib/pricing";

export interface DeliveryPickupStripProps {
  deliveryEnabled: boolean;
  zoneName: string;
  feeCents: number;
  minOrderCents: number;
}

export function DeliveryPickupStrip({
  deliveryEnabled,
  zoneName,
  feeCents,
  minOrderCents,
}: DeliveryPickupStripProps) {
  return (
    <section className="mx-auto mt-12 max-w-[1240px] px-4 md:mt-16 md:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[24px] bg-[#0F3D2E] p-6 text-[#FFF6E9] shadow-[var(--shadow-card)] md:p-10">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="space-y-3 md:col-span-7">
            <span className="inline-block rounded-full bg-[#F4A81D] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#14100D]">
              Palma Direct
            </span>
            <h2 className="font-display text-2xl font-bold leading-tight text-[#FFF6E9] md:text-[34px]">
              {deliveryEnabled ? en.home.deliveryHeading : en.home.pickupOnlyHeading}
            </h2>

            <div className="space-y-2.5 pt-2 text-[15px] text-[#E8DFD1]">
              {deliveryEnabled && (
                <p className="flex items-start gap-3">
                  <Bike className="mt-0.5 h-5 w-5 shrink-0 text-[#F4A81D]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#FFF6E9]">{zoneName}:</strong>{" "}
                    {formatEur(feeCents)} delivery fee · {formatEur(minOrderCents)} minimum order
                  </span>
                </p>
              )}
              <p className="flex items-start gap-3">
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-[#F4A81D]" aria-hidden="true" />
                <span>{en.home.pickupLine}</span>
              </p>
              <p className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#F4A81D]" aria-hidden="true" />
                <span>{en.brand.hoursSummary}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row md:col-span-5 md:flex-col md:items-end">
            <LinkButton
              href="/menu"
              variant="accent"
              size="lg"
              className="w-full md:w-auto md:min-w-[240px]"
            >
              Start your order
            </LinkButton>
            <a
              href={en.brand.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-[#FFF6E9] transition-colors hover:bg-white/20 md:w-auto md:min-w-[240px]"
            >
              <MapPin className="h-4 w-4 text-[#F4A81D]" aria-hidden="true" />
              <span>Open Passatge Pico del Veleta 8</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
