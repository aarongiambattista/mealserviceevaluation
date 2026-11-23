"use client";

import React from "react";
import { Scale } from "lucide-react";

export function Header({
  aboutOpen,
  onToggleAbout,
  onOpenInfra,
  onOpenApiKeys,
  hasConfiguredKeys,
}: {
  aboutOpen: boolean;
  onToggleAbout: () => void;
  onOpenInfra: () => void;
  onOpenApiKeys: () => void;
  hasConfiguredKeys: boolean;
}) {
  return (
    <header className="w-full border-b border-[var(--border)] bg-[var(--background)]">
      <div className="flex min-h-16 w-full flex-wrap items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8 2xl:px-10">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--primary)] text-[var(--primary-foreground)]"
            aria-hidden="true"
          >
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[16px] leading-snug font-semibold tracking-tight text-[var(--foreground)]">
              Meal Kit Value
            </div>
            <div className="text-[12px] leading-snug text-[var(--muted-foreground)]">
              Meal delivery vs. grocery evaluator
            </div>
          </div>
        </div>

        <nav aria-label="Site tools" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={aboutOpen}
            onClick={onToggleAbout}
            className={`inline-flex min-h-11 items-center justify-center rounded-[10px] border px-3.5 text-[14px] font-medium transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
              aboutOpen
                ? "border-[var(--primary)] bg-[var(--muted)] text-[var(--foreground)]"
                : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--muted)]"
            }`}
          >
            About
          </button>
          <button
            type="button"
            onClick={onOpenInfra}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
          >
            Infrastructure
          </button>
          <button
            type="button"
            onClick={onOpenApiKeys}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
          >
            <span>API keys</span>
            {hasConfiguredKeys && (
              <span
                className="h-2 w-2 rounded-full bg-[var(--good-dot)]"
                aria-label="Custom API keys active"
              />
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
