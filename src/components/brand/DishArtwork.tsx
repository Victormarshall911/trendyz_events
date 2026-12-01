import React from "react";
import Image from "next/image";
import { UtensilsCrossed, Flame } from "lucide-react";

const WARM_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iMzIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjMyIiBmaWxsPSIjMkEyMjFCIi8+PGNpcmNsZSBjeD0iMjAiIGN5PSIxNiIgcj0iMTAiIGZpbGw9IiNGNEE4MUQiIGZpbGwtb3BhY2l0eT0iMC4zNSIvPjwvc3ZnPg==";

interface PalettePreset {
  bg: string;
  ring: string;
  bowl: string;
  accent: string;
  ink: string;
  label: string;
}

const PRESETS: Record<string, PalettePreset> = {
  "rice-dishes": {
    bg: "bg-[#C93610]",
    ring: "#F4A81D",
    bowl: "#FFF6E9",
    accent: "#F4A81D",
    ink: "text-[#FFF6E9]",
    label: "Slow-simmered",
  },
  "swallow-and-soups": {
    bg: "bg-[#0F3D2E]",
    ring: "#F4A81D",
    bowl: "#FFF6E9",
    accent: "#E8481C",
    ink: "text-[#FFF6E9]",
    label: "Soup & swallow",
  },
  "plantain-and-fish": {
    bg: "bg-[#F4A81D]",
    ring: "#0F3D2E",
    bowl: "#1A1410",
    accent: "#C93610",
    ink: "text-[#1A1410]",
    label: "Crispy & sweet",
  },
  "pepper-soup": {
    bg: "bg-[#1A1410]",
    ring: "#E8481C",
    bowl: "#FFF6E9",
    accent: "#F4A81D",
    ink: "text-[#FFF6E9]",
    label: "Hot spiced broth",
  },
  default: {
    bg: "bg-[#1B4D3C]",
    ring: "#F4A81D",
    bowl: "#FFF6E9",
    accent: "#F4A81D",
    ink: "text-[#FFF6E9]",
    label: "Made fresh",
  },
};

export interface DishArtworkProps {
  imageUrl?: string | null;
  alt: string;
  categorySlug?: string;
  dishName: string;
  sizes: string;
  priority?: boolean;
  className?: string;
  compact?: boolean;
}

export function DishArtwork({
  imageUrl,
  alt,
  categorySlug = "default",
  dishName,
  sizes,
  priority = false,
  className = "",
  compact = false,
}: DishArtworkProps) {
  if (imageUrl) {
    return (
      <div className={`relative overflow-hidden bg-subtle ${className}`}>
        <Image
          src={imageUrl}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          placeholder="blur"
          blurDataURL={WARM_BLUR_DATA_URL}
          className="object-cover transition-transform duration-200 ease-out md:group-hover:scale-[1.04]"
        />
      </div>
    );
  }

  const preset = PRESETS[categorySlug] ?? PRESETS.default;

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex flex-col items-center justify-center overflow-hidden p-3 select-none ${preset.bg} ${preset.ink} ${className}`}
    >
      {/* Editorial geometric ring motif */}
      <svg
        aria-hidden="true"
        viewBox="0 0 160 120"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        preserveAspectRatio="xMidYMid slice"
      >
        <circle cx="132" cy="22" r="34" fill="none" stroke={preset.ring} strokeWidth="6" />
        <circle cx="24" cy="106" r="24" fill={preset.accent} opacity="0.55" />
        <path d="M16 26 L44 26" stroke={preset.ring} strokeWidth="3" strokeLinecap="round" />
      </svg>

      <div className="relative z-10 flex flex-col items-center text-center">
        <div
          className="mb-1.5 flex h-11 w-11 items-center justify-center rounded-full border-2"
          style={{ borderColor: preset.ring, backgroundColor: "rgba(255,255,255,0.10)" }}
        >
          {categorySlug === "pepper-soup" ? (
            <Flame className="h-5 w-5" aria-hidden="true" />
          ) : (
            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
          )}
        </div>
        {!compact && (
          <>
            <span className="font-display text-sm font-bold leading-tight line-clamp-2 max-w-[160px]">
              {dishName}
            </span>
            <span className="mt-1 rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
              {preset.label}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

