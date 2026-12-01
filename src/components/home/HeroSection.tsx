import React from "react";
import Image from "next/image";
import { Phone, ArrowRight, Sparkles } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { en } from "@/i18n/en";
import type { StoreStatus } from "@/lib/hours";
import savourImg from "../../../img/savour.jpeg";

export interface HeroSectionProps {
  status: StoreStatus;
  deliveryEnabled?: boolean;
  imageSrc?: string;
  videoSrc?: string;
}

export function HeroSection({
  status,
  deliveryEnabled = true,
  imageSrc,
  videoSrc,
}: HeroSectionProps) {
  return (
    <section className="mx-auto max-w-[1240px] px-0 md:px-6 md:pt-5 lg:px-8 lg:pt-6">
      <div className="relative overflow-hidden bg-[#14100D] text-[#FFF6E9] md:rounded-[28px] md:border md:border-line/30 md:shadow-[var(--shadow-card)]">
        {/* Stacked visual-top/CTA-bottom on mobile; 2-col split on tablet & desktop */}
        <div className="relative flex flex-col md:grid md:min-h-[450px] md:grid-cols-12 md:items-center lg:min-h-[540px]">
          {/* Visual Layer */}
          <div className="relative flex items-center justify-center px-5 pt-6 pb-2 md:order-2 md:col-span-5 md:h-full md:px-0 md:py-8 md:pr-8 lg:col-span-6 lg:py-10 lg:pr-12">
            {/* Warm radial pedestal glow behind the cream poster card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(244,168,29,0.22)_0%,rgba(20,16,13,0)_68%)]"
            />
            <div className="relative z-10 aspect-[1824/2060] w-full max-w-[258px] overflow-hidden rounded-[22px] border border-[#F4A81D]/35 bg-[#FFFDF9] shadow-[0_24px_56px_-12px_rgba(0,0,0,0.68)] sm:max-w-[290px] md:max-w-[264px] lg:max-w-[384px] lg:rounded-[26px]">
              {videoSrc ? (
                <video
                  src={videoSrc}
                  poster={imageSrc ?? "/images/savour.jpeg"}
                  autoPlay
                  muted
                  loop
                  playsInline
                  aria-label="Fresh Nigerian dishes cooked at TRENDYZ EVENTS N KITCHEN"
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <Image
                  src={imageSrc ?? savourImg}
                  alt="TRENDYZ EVENTS N KITCHEN — Savor The Extraordinary! A taste of Nigeria in Spain featuring signature Nigerian dishes"
                  fill
                  placeholder={imageSrc ? undefined : "blur"}
                  priority
                  quality={95}
                  sizes="(max-width: 768px) 290px, (max-width: 1024px) 264px, 384px"
                  className="object-cover object-top"
                />
              )}
            </div>
          </div>

          {/* Copy & Thumb-Zone CTA Layer */}
          <div className="relative z-10 flex flex-col justify-end px-5 pt-3 pb-7 sm:px-8 md:order-1 md:col-span-7 md:justify-center md:px-9 md:py-9 lg:col-span-6 lg:px-14 lg:py-12">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F4A81D]/40 bg-[#14100D]/85 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F4A81D]">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{deliveryEnabled ? en.home.eyebrow : en.home.eyebrowPickupOnly}</span>
            </div>

            <h1 className="mt-3 font-display text-[42px] font-extrabold leading-[1.02] tracking-[-0.03em] text-[#FFF6E9] md:text-[54px] lg:text-[64px]">
              {en.home.heroTitle}
            </h1>

            <p className="mt-3 max-w-md text-[16px] leading-relaxed text-[#E6DDD0] md:text-[18px]">
              {en.home.heroSubtitle}
            </p>

            {!status.isOpenNow && status.orderingEnabled && (
              <p className="mt-3 inline-flex w-fit items-center rounded-xl border border-[#F4A81D]/35 bg-[#312412]/90 px-3 py-1.5 text-xs font-semibold text-[#F4A81D]">
                {status.sublineText} · Pre-orders open
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <LinkButton
                href="/menu"
                variant="accent"
                size="lg"
                className="w-full whitespace-nowrap sm:w-auto sm:min-w-[190px]"
              >
                <span>{en.home.heroPrimaryCta}</span>
                <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </LinkButton>

              <a
                href={en.brand.phoneHref}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-base font-bold text-[#FFF6E9] backdrop-blur-xs transition-colors hover:bg-white/20 active:scale-[0.97] sm:w-auto"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#F4A81D]" aria-hidden="true" />
                <span>
                  {en.home.heroSecondaryCta} · {en.brand.phoneDisplay}
                </span>
              </a>
            </div>

            <p className="mt-4 text-xs font-medium text-[#C8BAAB]">{en.home.heroQuickNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
