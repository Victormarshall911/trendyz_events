import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { en } from "@/i18n/en";
import cookedImg from "../../../img/cooked.jpeg";

export function StorySection() {
  return (
    <section className="mx-auto mt-12 max-w-[1240px] px-4 md:mt-16 md:px-6 lg:px-8">
      <div className="grid items-center gap-6 overflow-hidden rounded-[24px] border border-line bg-surface p-4 shadow-[var(--shadow-card)] md:grid-cols-12 md:gap-10 md:p-8">
        <div className="relative mx-auto aspect-[1824/2366] w-full max-w-[340px] overflow-hidden rounded-[20px] border border-line/60 bg-canvas md:col-span-5 md:max-w-none lg:col-span-4">
          <Image
            src={cookedImg}
            alt="Hands serving smoky Jollof rice, roasted chicken, and crisp fried plantain from TRENDYZ EVENTS N KITCHEN"
            fill
            placeholder="blur"
            quality={95}
            sizes="(max-width: 768px) 340px, (max-width: 1024px) 300px, 360px"
            className="object-cover"
          />
        </div>

        <div className="space-y-4 px-1 pb-2 md:col-span-7 md:px-0 md:pb-0 lg:col-span-8">
          <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink md:text-[32px]">
            {en.home.storyHeading}
          </h2>
          <p className="max-w-xl text-base leading-relaxed text-ink-muted">{en.home.storyBody}</p>
          <Link
            href="/about"
            className="inline-flex min-h-12 items-center gap-2 rounded-full border border-line-input bg-canvas px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-subtle"
          >
            <span>{en.home.storyLink}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

