"use client";

import React from "react";

export function AboutPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <section
      aria-label="About Meal Kit Value"
      className="mb-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-3.5">
        <div>
          <h2 className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
            How Meal Kit Value works
          </h2>
          <p className="mt-0.5 text-[14px] text-[var(--muted-foreground)]">
            Compare pre-portioned meal delivery boxes against real supermarket shelf prices one meal at a time.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
        >
          Hide
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="space-y-1.5">
          <h3 className="text-[14px] font-semibold text-[var(--foreground)]">
            1. Add meals via text or screenshots
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
            Paste recipe text or drop up to 10 screenshots (Ctrl+V). Multi-card menu screenshots are automatically split into separate meal tabs, and menu titles without weights are decomposed into standard meal-kit portions.
          </p>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[14px] font-semibold text-[var(--foreground)]">
            2. Value ratio thresholds
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
            Ratio equals your plan cost per meal divided by store ingredient cost.{" "}
            <strong className="font-semibold text-[var(--good-fg)]">Good value (&le;1.75x)</strong>{" "}
            has low convenience markup;{" "}
            <strong className="font-semibold text-[var(--ok-fg)]">OK value (1.75–2.75x)</strong>{" "}
            reflects standard delivery convenience;{" "}
            <strong className="font-semibold text-[var(--bad-fg)]">Bad value (&gt;2.75x)</strong>{" "}
            flags steep markups on low-cost staples.
          </p>
        </div>

        <div className="space-y-1.5">
          <h3 className="text-[14px] font-semibold text-[var(--foreground)]">
            3. Grocery data sources
          </h3>
          <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
            Ingredients are matched against Kroger live store pricing (when API keys are set), Open Food Facts / Open Prices supermarket receipts, and normalized US retail package baselines across Walmart, ALDI, Kroger, and Target.
          </p>
        </div>
      </div>
    </section>
  );
}
