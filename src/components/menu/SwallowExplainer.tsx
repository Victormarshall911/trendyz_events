"use client";

import React, { useState } from "react";
import { Info, ChevronDown } from "lucide-react";
import { en } from "@/i18n/en";

export function SwallowExplainer({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-2xl border border-line bg-subtle/70 px-3.5 py-2.5">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-10 w-full items-center justify-between gap-2 text-left text-sm font-bold text-forest cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{en.menu.swallowExplainerLink}</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className="mt-2.5 space-y-2 border-t border-line pt-2.5 text-sm text-ink">
          <p className="text-ink-muted leading-relaxed">{en.menu.swallowExplainerBody}</p>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {en.menu.swallows.map((s) => (
              <li
                key={s.name}
                className="rounded-xl border border-line/70 bg-surface px-3 py-2 text-xs"
              >
                <strong className="font-bold text-ink">{s.name}:</strong>{" "}
                <span className="text-ink-muted">{s.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

