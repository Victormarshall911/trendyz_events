import React from "react";

/**
 * Low-contrast geometric divider strip inspired by Adire / Ankara textiles.
 * Strictly decorative — never placed behind text.
 */
export function AdireDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`h-3 w-full overflow-hidden opacity-[0.12] ${className}`}
    >
      <svg className="h-full w-full text-forest" preserveAspectRatio="none">
        <defs>
          <pattern id="adire-strip" width="32" height="12" patternUnits="userSpaceOnUse">
            <path
              d="M0 6 L8 1 L16 6 L24 1 L32 6 L24 11 L16 6 L8 11 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="8" cy="6" r="1.3" fill="currentColor" />
            <circle cx="24" cy="6" r="1.3" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="12" fill="url(#adire-strip)" />
      </svg>
    </div>
  );
}

