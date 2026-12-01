"use client";

import React from "react";

const DOTS = [
  { tx: "-68px", ty: "-44px", color: "#F4A81D" },
  { tx: "68px", ty: "-42px", color: "#C93610" },
  { tx: "-48px", ty: "-72px", color: "#0F3D2E" },
  { tx: "52px", ty: "-70px", color: "#F4A81D" },
  { tx: "-82px", ty: "6px", color: "#C93610" },
  { tx: "84px", ty: "8px", color: "#0F3D2E" },
  { tx: "-22px", ty: "-82px", color: "#E8481C" },
  { tx: "24px", ty: "-82px", color: "#1A5E3A" },
];

export function ConfettiBurst() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-0 w-0">
      {DOTS.map((dot, idx) => (
        <span
          key={idx}
          className="confetti-dot absolute -top-1 -left-1.5 h-3 w-3 rounded-sm"
          style={
            {
              backgroundColor: dot.color,
              "--tx": dot.tx,
              "--ty": dot.ty,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

