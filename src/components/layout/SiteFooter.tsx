import React from "react";
import Link from "next/link";
import { MapPin, Phone, Clock } from "lucide-react";
import { Wordmark } from "@/components/brand/Wordmark";
import { AdireDivider } from "@/components/brand/AdireDivider";
import { en } from "@/i18n/en";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-[#1A1410] text-[#FFF6E9]">
      <AdireDivider className="opacity-20" />
      <div className="mx-auto max-w-[1240px] px-4 py-12 pb-28 md:px-6 md:pb-12 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-4">
            <Wordmark showSubtitleAlways tone="light" size="footer" />
            <p className="text-sm font-medium text-[#C8BAAB]">
              {en.brand.fullName} — West African comfort cooking in Palma de Mallorca.
            </p>
            <p className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-semibold text-[#F4A81D]">
              {en.footer.vatLine}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="font-display text-base font-bold text-[#FFF6E9]">Find & Call</h2>
            <p className="flex items-start gap-2.5 text-[#C8BAAB]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F4A81D]" aria-hidden="true" />
              <a
                href={en.brand.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                {en.brand.addressLine}
              </a>
            </p>
            <p className="flex items-center gap-2.5 text-[#C8BAAB]">
              <Phone className="h-4 w-4 shrink-0 text-[#F4A81D]" aria-hidden="true" />
              <a
                href={en.brand.phoneHref}
                className="font-semibold text-[#FFF6E9] underline decoration-white/30 underline-offset-4 hover:text-[#F4A81D]"
              >
                {en.brand.phoneDisplay}
              </a>
            </p>
            <p className="flex items-center gap-2.5 text-[#C8BAAB]">
              <Clock className="h-4 w-4 shrink-0 text-[#F4A81D]" aria-hidden="true" />
              <span>{en.brand.hoursSummary}</span>
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="font-display text-base font-bold text-[#FFF6E9]">Quick links & Legal</h2>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-[#C8BAAB]">
              <li>
                <Link href="/menu" className="hover:text-white">
                  {en.nav.menu}
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white">
                  {en.nav.about}
                </Link>
              </li>
              <li>
                <Link href="/legal/notice" className="hover:text-white">
                  {en.footer.legalLinks.notice}
                </Link>
              </li>
              <li>
                <Link href="/legal/privacy" className="hover:text-white">
                  {en.footer.legalLinks.privacy}
                </Link>
              </li>
              <li>
                <Link href="/legal/cookies" className="hover:text-white">
                  {en.footer.legalLinks.cookies}
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-white">
                  {en.footer.legalLinks.terms}
                </Link>
              </li>
            </ul>
            <p className="pt-2 text-xs text-[#C8BAAB]">{en.footer.acceptedPayments}</p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-[#C8BAAB] md:flex-row md:items-center">
          <p>
            © {new Date().getFullYear()} {en.brand.fullName}. {en.footer.rights}
          </p>
          <p>Palma de Mallorca · Illes Balears, Spain</p>
        </div>
      </div>
    </footer>
  );
}

