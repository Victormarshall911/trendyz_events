"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-[620px] flex-col items-center px-4 py-16 text-center">
      <div className="w-full rounded-[24px] border border-line bg-surface p-8 shadow-[var(--shadow-card)]">
        <h1 className="font-display text-2xl font-extrabold text-ink md:text-3xl">
          Something went wrong loading this page
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Please try reloading once. If the issue keeps happening, you can call{" "}
          <a href="tel:+34631611759" className="font-bold text-ink underline underline-offset-4">
            +34 631 611 759
          </a>{" "}
          to order directly.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-ink-muted">Error ref: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-forest px-6 text-sm font-bold text-[#FFF6E9]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-full border border-line-input bg-canvas px-6 text-sm font-bold text-ink"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

