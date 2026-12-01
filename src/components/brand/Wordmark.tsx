import React from "react";
import Image from "next/image";
import logoImg from "../../../img/logo.jpg";
import { en } from "@/i18n/en";

export interface WordmarkProps {
  compactOnMobile?: boolean;
  showSubtitleAlways?: boolean;
  tone?: "default" | "light";
  size?: "header" | "footer" | "badge";
}

export function Wordmark({
  tone = "default",
  size = "header",
}: WordmarkProps) {
  const boxSize =
    size === "footer"
      ? "h-[72px] w-[94px]"
      : size === "badge"
        ? "h-[54px] w-[70px]"
        : "h-[54px] w-[70px] md:h-[62px] md:w-[80px]";

  const logoGraphic = (
    <span className={`relative inline-block shrink-0 overflow-hidden ${boxSize}`}>
      <Image
        src={logoImg}
        alt={en.brand.fullName}
        priority
        quality={95}
        sizes="260px"
        className="pointer-events-none h-auto w-[174%] max-w-none -translate-x-[20.8%] -translate-y-[29.9%] mix-blend-multiply select-none"
      />
    </span>
  );

  if (tone === "light") {
    return (
      <span className="inline-flex items-center rounded-2xl bg-[#FFF6E9] px-3.5 py-2 shadow-xs">
        {logoGraphic}
      </span>
    );
  }

  return logoGraphic;
}
