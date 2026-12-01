import React from "react";
import { Skeleton } from "@/components/ui/Skeleton";

export function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 md:px-6 lg:px-8" aria-busy="true">
      <Skeleton className="h-10 w-44" />
      <Skeleton className="mt-2 h-5 w-72" />
      <Skeleton className="mt-6 h-12 w-full rounded-full" />
      <div className="mt-3 flex gap-2 overflow-hidden">
        <Skeleton className="h-12 w-24 shrink-0 rounded-full" />
        <Skeleton className="h-12 w-28 shrink-0 rounded-full" />
        <Skeleton className="h-12 w-28 shrink-0 rounded-full" />
        <Skeleton className="h-12 w-24 shrink-0 rounded-full" />
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-36 w-full rounded-[20px]" />
        ))}
      </div>
    </div>
  );
}

