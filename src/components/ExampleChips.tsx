"use client";

import React from "react";
import { ExamplePreset } from "@/lib/sample-data";
import { verdictTokens } from "@/lib/value";

export function ExampleChips({
  examples,
  activeId,
  onSelect,
  onClear,
  hasMeals,
}: {
  examples: ExamplePreset[];
  activeId: string | null;
  onSelect: (preset: ExamplePreset) => void;
  onClear: () => void;
  hasMeals: boolean;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-[14px] font-medium text-[var(--muted-foreground)]">
        Try an example
      </span>
      {examples.map((ex) => {
        const tokens = verdictTokens(ex.verdict);
        const isSelected = activeId === ex.id;
        return (
          <button
            key={ex.id}
            type="button"
            onClick={() => onSelect(ex)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[14px] font-medium transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
              isSelected
                ? "border-[var(--primary)] bg-[var(--muted)] text-[var(--foreground)]"
                : "border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:bg-[var(--muted)]"
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: tokens.dot }}
              aria-hidden="true"
            />
            <span>{ex.label}</span>
          </button>
        );
      })}
      {hasMeals && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex min-h-11 items-center rounded-full px-3 text-[12px] font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
        >
          Clear
        </button>
      )}
    </div>
  );
}
