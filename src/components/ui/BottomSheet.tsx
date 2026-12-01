"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** "sheet": mobile bottom sheet + desktop modal. "drawer": mobile bottom sheet + desktop right side drawer. */
  variant?: "sheet" | "drawer";
}

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  const selector =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute("disabled") && el.getAttribute("aria-hidden") !== "true"
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
  variant = "sheet",
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const dragStartYRef = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  useEffect(() => {
    if (!open) return;

    triggerRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 20);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab") {
        const focusables = getFocusableElements(panelRef.current);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth >= 768) return;
    if ((e.target as HTMLElement).closest("button")) return;
    dragStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return;
    const delta = Math.max(0, e.clientY - dragStartYRef.current);
    setDragOffsetY(delta);
  };

  const handleDragEnd = () => {
    if (dragStartYRef.current === null) return;
    dragStartYRef.current = null;
    if (dragOffsetY > 90) {
      setDragOffsetY(0);
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  const isDrawer = variant === "drawer";

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex items-end ${
            isDrawer ? "md:items-stretch md:justify-end" : "justify-center md:items-center md:p-4"
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          />

          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={isDrawer ? { x: 40, opacity: 0 } : { y: 36, opacity: 0 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={isDrawer ? { x: 40, opacity: 0 } : { y: 36, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={dragOffsetY > 0 ? { transform: `translateY(${dragOffsetY}px)` } : undefined}
            className={`relative z-10 flex w-full flex-col overflow-hidden bg-elevated shadow-[var(--shadow-sheet)] focus:outline-none focus-visible:!outline-none ${
              isDrawer
                ? "max-h-[92dvh] rounded-t-[24px] md:h-full md:max-h-dvh md:max-w-[440px] md:rounded-t-none md:rounded-l-[24px] md:border-l md:border-line"
                : "max-h-[92dvh] rounded-t-[24px] md:max-w-lg md:rounded-[24px] md:border md:border-line"
            }`}
          >
            <div
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              className="flex shrink-0 touch-none items-center justify-between border-b border-line px-5 py-3.5"
            >
              <div className="flex flex-1 flex-col gap-1 pr-2">
                <span
                  aria-hidden="true"
                  className="mx-auto mb-1 block h-1 w-10 rounded-full bg-line-input/50 md:hidden"
                />
                <h2 className="font-display text-xl font-bold tracking-tight text-ink">
                  {title}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-ink transition-colors hover:bg-subtle cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="shrink-0 border-t border-line bg-surface px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
