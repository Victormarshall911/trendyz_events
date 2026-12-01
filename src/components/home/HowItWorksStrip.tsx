import React from "react";
import { en } from "@/i18n/en";

export function HowItWorksStrip() {
  return (
    <section className="mx-auto mt-12 max-w-[1240px] px-4 md:mt-16 md:px-6 lg:px-8">
      <h2 className="font-display text-2xl font-bold tracking-tight text-ink md:text-[32px]">
        {en.home.howItWorksHeading}
      </h2>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {en.home.steps.map((step) => (
          <div
            key={step.num}
            className="flex items-start gap-4 rounded-[20px] border border-line bg-surface p-5 shadow-[var(--shadow-card)] md:flex-col md:gap-3"
          >
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-palm font-display text-lg font-extrabold text-on-palm tabular-nums">
              {step.num}
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{step.body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

