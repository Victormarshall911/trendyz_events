import React from "react";
import { en } from "@/i18n/en";

export function LegalDraftNotice({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-[780px] px-4 py-12 md:px-6">
      <h1 className="font-display text-3xl font-extrabold text-ink">{title}</h1>
      <p className="mt-3 rounded-2xl border border-status-closed/30 bg-status-closed-bg px-4 py-3 text-sm font-semibold text-status-closed">
        Draft placeholder for {en.brand.fullName} — requires Spanish legal review (GDPR / LOPDGDD / LSSI-CE) and client NIF/CIF before production launch. Completed in Phase 6.
      </p>
      <div className="mt-6 space-y-3 text-sm text-ink-muted">
        <p>Operator: {en.brand.fullName} (Legal entity &amp; NIF/CIF placeholder)</p>
        <p>Address: {en.brand.addressLine}</p>
        <p>Phone: {en.brand.phoneDisplay}</p>
      </div>
    </div>
  );
}

