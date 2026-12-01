import React from "react";
import { AlertTriangle, Phone } from "lucide-react";
import { en } from "@/i18n/en";

export function ServiceUnavailableBanner() {
  return (
    <div
      role="status"
      className="mx-auto mt-6 max-w-[1240px] px-4 md:px-6 lg:px-8"
    >
      <div className="flex flex-col gap-3 rounded-[20px] border border-[#C93610]/30 bg-subtle p-4 text-ink sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-[#C93610]"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-bold">Live menu is temporarily unavailable.</p>
            <p className="mt-0.5 text-ink-muted">
              Call us directly to order, or check{" "}
              <a href="/api/health" className="font-semibold underline underline-offset-4">
                /api/health
              </a>{" "}
              if you are setting up deployment.
            </p>
          </div>
        </div>
        <a
          href={en.brand.phoneHref}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-forest px-4 py-2 text-sm font-bold text-[#FFF6E9] transition-opacity hover:opacity-90"
        >
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span>{en.brand.phoneDisplay}</span>
        </a>
      </div>
    </div>
  );
}

