import React from "react";
import type { StoreStatus } from "@/lib/hours";

export interface OpenStatusBadgeProps {
  status: StoreStatus;
  compact?: boolean;
}

export function OpenStatusBadge({ status, compact = false }: OpenStatusBadgeProps) {
  const isLive = status.isOpenNow && status.orderingEnabled;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[13px] font-semibold leading-tight ${
        isLive
          ? "border-status-open/25 bg-status-open-bg text-status-open"
          : "border-status-closed/25 bg-status-closed-bg text-status-closed"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${
          isLive ? "bg-status-open" : "bg-status-closed"
        }`}
      />
      <span className="whitespace-nowrap">
        {compact ? (
          isLive ? (
            status.currentCloseTimeLabel === "midnight" ? (
              "Open til 00:00"
            ) : (
              status.headlineBadge
            )
          ) : (
            status.nextOpeningLabel?.replace("Opens today at ", "Closed · ") ?? status.headlineBadge
          )
        ) : (
          <>
            <strong className="font-bold">{status.headlineBadge}</strong>
            <span className="mx-1 opacity-70">·</span>
            <span>{status.sublineText}</span>
          </>
        )}
      </span>
    </div>
  );
}

