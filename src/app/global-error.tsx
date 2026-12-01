"use client";

import React, { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled root layout error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-[#FFF6E9] px-4 font-sans text-[#1A1410]">
        <div className="w-full max-w-[540px] rounded-[24px] border border-[#E5D5BE] bg-[#FFFDF9] p-8 text-center shadow-sm">
          <h1 className="text-2xl font-extrabold">TRENDYZ EVENTS N KITCHEN</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5C4E41]">
            We hit a temporary server issue loading this page. Reload to try again, or call{" "}
            <a href="tel:+34631611759" className="font-bold text-[#1A1410] underline">
              +34 631 611 759
            </a>{" "}
            to order directly.
          </p>
          {error.digest && (
            <p className="mt-3 font-mono text-xs text-[#5C4E41]">Error ref: {error.digest}</p>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#0F3D2E] px-6 text-sm font-bold text-[#FFF6E9]"
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}

