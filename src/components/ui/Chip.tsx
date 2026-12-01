import React from "react";

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export function Chip({
  active = false,
  className = "",
  children,
  type = "button",
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={`inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-[15px] font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap ${
        active
          ? "border-forest bg-forest text-on-forest shadow-sm"
          : "border-line-input/60 bg-surface text-ink hover:bg-subtle"
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

