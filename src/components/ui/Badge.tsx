import React from "react";

export type BadgeTone = "popular" | "spicy" | "forest" | "neutral" | "soldout";

const TONE_CLASSES: Record<BadgeTone, string> = {
  popular: "bg-palm text-on-palm border-transparent",
  spicy: "bg-jollof text-on-jollof border-transparent",
  forest: "bg-forest text-on-forest border-transparent",
  neutral: "bg-subtle text-ink border-line",
  soldout: "bg-surface text-ink-muted border-line-input",
};

export interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold leading-tight tracking-wide ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

