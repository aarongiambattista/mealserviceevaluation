"use client";

import React from "react";

export function LoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Evaluating meal value"
      className="space-y-5"
    >
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]">
        {/* Skeleton tab strip */}
        <div className="border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <div className="mb-3 h-3.5 w-40 animate-pulse rounded bg-[var(--muted)]" />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[0, 1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-10 animate-pulse rounded-[10px] bg-[var(--muted)]"
              />
            ))}
          </div>
        </div>

        {/* Skeleton hero */}
        <div className="space-y-5 p-6">
          <div className="space-y-2">
            <div className="h-6 w-32 animate-pulse rounded bg-[var(--muted)]" />
            <div className="h-8 w-3/4 animate-pulse rounded bg-[var(--muted)]" />
          </div>
          <div className="h-32 w-full animate-pulse rounded-xl bg-[var(--muted)]" />
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
            {[0, 1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]"
              />
            ))}
          </div>
        </div>
      </div>

      {/* Skeleton table */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
        <div className="mb-4 h-5 w-56 animate-pulse rounded bg-[var(--muted)]" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-12 w-full animate-pulse rounded-[8px] bg-[var(--muted)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
