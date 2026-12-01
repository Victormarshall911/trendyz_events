"use client";

import React from "react";
import { MotionConfig } from "framer-motion";
import { useCartStore } from "@/store/cart";

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const announcement = useCartStore((s) => s.announcement);

  return (
    <MotionConfig reducedMotion="user">
      {children}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </MotionConfig>
  );
}
