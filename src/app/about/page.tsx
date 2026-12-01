import React from "react";
import Image from "next/image";
import { MapPin, Phone, Clock } from "lucide-react";
import { en } from "@/i18n/en";
import { LinkButton } from "@/components/ui/Button";
import aboutImg from "../../../img/about.jpeg";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1080px] px-4 py-10 md:px-6 lg:px-8">
      <div className="grid gap-8 md:grid-cols-12 md:items-center">
        <div className="space-y-4 md:col-span-6">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink md:text-[44px]">
            {en.brand.fullName}
          </h1>
          <p className="text-base leading-relaxed text-ink-muted">{en.home.storyBody}</p>
          <div className="space-y-2.5 rounded-[20px] border border-line bg-surface p-5 text-sm">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
              <a
                href={en.brand.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink underline underline-offset-4"
              >
                {en.brand.addressLine}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-forest" />
              <a href={en.brand.phoneHref} className="font-bold text-ink">
                {en.brand.phoneDisplay}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-forest" />
              <span className="text-ink-muted">{en.brand.hoursSummary}</span>
            </p>
            <p className="pt-2 text-sm font-medium text-ink">
              Planning an event? Call us at{" "}
              <a href={en.brand.phoneHref} className="font-bold underline underline-offset-4">
                {en.brand.phoneDisplay}
              </a>
              .
            </p>
          </div>
          <LinkButton href="/menu" variant="primary" size="lg">
            Order pickup or delivery
          </LinkButton>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-line bg-surface shadow-[var(--shadow-card)] md:col-span-6">
          <Image
            src={aboutImg}
            alt="TRENDYZ EVENTS N KITCHEN signature dishes and brand showcase"
            placeholder="blur"
            priority
            sizes="(max-width: 768px) 100vw, 520px"
            className="h-auto w-full object-contain"
          />
        </div>
      </div>
    </div>
  );
}
