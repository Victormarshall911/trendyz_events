import React from "react";
import Link from "next/link";

export type ButtonVariant = "primary" | "secondary" | "accent" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-forest text-on-forest hover:bg-forest-hover shadow-sm border border-transparent",
  secondary:
    "bg-surface text-ink border border-line-input hover:bg-subtle",
  accent:
    "bg-palm text-on-palm hover:brightness-95 shadow-sm border border-transparent",
  ghost:
    "bg-transparent text-ink hover:bg-subtle border border-transparent",
  danger:
    "bg-jollof text-on-jollof hover:brightness-95 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: "min-h-12 px-5 py-2.5 text-base",
  lg: "min-h-[54px] px-6 py-3 text-base",
};

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-full font-bold tracking-tight transition-transform duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export interface LinkButtonProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: LinkButtonProps) {
  return (
    <Link
      href={href}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </Link>
  );
}

