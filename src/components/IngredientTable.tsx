"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  CostBasis,
  IngredientRow,
  Meal,
  Verdict,
  formatUsd,
  verdictTokens,
} from "@/lib/value";

export function IngredientTable({
  meal,
  servings,
  basis,
  verdict,
  isRepricing,
  onSaveRows,
}: {
  meal: Meal;
  servings: number;
  basis: CostBasis;
  verdict: Verdict;
  isRepricing: boolean;
  onSaveRows: (updatedRows: IngredientRow[]) => void;
}) {
  const [editing, setEditing] = React.useState(false);
  const [draftRows, setDraftRows] = React.useState<IngredientRow[]>(meal.rows);

  React.useEffect(() => {
    setDraftRows(meal.rows);
    setEditing(false);
  }, [meal]);

  const tokens = verdictTokens(verdict);
  const activeRows = editing ? draftRows : meal.rows;

  const portionTotal = activeRows.reduce((s, r) => s + r.portionPrice, 0);
  const packTotal = activeRows.reduce((s, r) => s + r.packPrice, 0);

  const handleAddItem = () => {
    setEditing(true);
    setDraftRows((prev) => [
      ...prev,
      {
        id: `added-${Date.now()}`,
        name: "Cremini Mushrooms",
        quantity: "4 oz",
        numericQuantity: 4,
        unit: "oz",
        store: "US grocery avg",
        item: "Sliced Baby Bella Mushrooms · 8 oz pack",
        portionPrice: 1.25,
        packPrice: 2.49,
      },
    ]);
  };

  const handleFieldChange = (
    idx: number,
    field: "name" | "quantity",
    value: string
  ) => {
    setDraftRows((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleRemoveRow = (idx: number) => {
    const next = draftRows.filter((_, i) => i !== idx);
    setDraftRows(next);
    if (!editing) {
      onSaveRows(next);
    }
  };

  const handleCommit = () => {
    const cleaned = draftRows.filter((r) => r.name.trim().length > 0);
    setEditing(false);
    onSaveRows(cleaned);
  };

  return (
    <section
      aria-label="Grocery ingredient breakdown"
      className="mt-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]"
    >
      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
            Grocery ingredient breakdown
          </h3>
          <p className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
            Matched {activeRows.length} ingredients against supermarket pack sizes and unit prices
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddItem}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add item</span>
          </button>

          {editing ? (
            <button
              type="button"
              disabled={isRepricing}
              onClick={handleCommit}
              className="inline-flex min-h-11 items-center rounded-[10px] bg-[var(--primary)] px-4 text-[14px] font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[#223b5c] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none disabled:opacity-60"
            >
              {isRepricing ? "Updating..." : "Save quantities"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex min-h-11 items-center rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3.5 text-[14px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--muted)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
            >
              Edit quantities
            </button>
          )}
        </div>
      </div>

      {/* Horizontally Scrollable Table (min-w 760px) */}
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Column Headers */}
          <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,2.2fr)_minmax(0,1.6fr)_96px_96px] items-center gap-4 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-[12px] font-medium text-[var(--muted-foreground)]">
            <div>Meal ingredient</div>
            <div>Grocery match</div>
            <div>Pack used</div>
            <div className="text-right">Portion</div>
            <div className="text-right">Full pack</div>
          </div>

          {/* Rows */}
          <div className="divide-y divide-[var(--border)]">
            {activeRows.map((row, idx) => {
              const rawPct =
                row.packPrice > 0
                  ? Math.round((row.portionPrice / row.packPrice) * 100)
                  : 0;
              const barWidth = Math.min(100, Math.max(4, rawPct));

              return (
                <div
                  key={row.id || idx}
                  className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,2.2fr)_minmax(0,1.6fr)_96px_96px] items-center gap-4 px-5 py-[14px] text-[14px] transition-colors hover:bg-[var(--surface)]"
                >
                  {/* Meal ingredient */}
                  <div className="min-w-0">
                    {editing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          aria-label={`Ingredient name ${idx + 1}`}
                          value={row.name}
                          onChange={(e) =>
                            handleFieldChange(idx, "name", e.target.value)
                          }
                          className="min-h-11 min-w-0 flex-1 rounded-[8px] border border-[var(--border)] px-2.5 text-[14px] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
                        />
                        <input
                          type="text"
                          aria-label={`Ingredient quantity ${idx + 1}`}
                          value={row.quantity}
                          onChange={(e) =>
                            handleFieldChange(idx, "quantity", e.target.value)
                          }
                          className="min-h-11 w-24 rounded-[8px] border border-[var(--border)] px-2.5 text-[14px] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${row.name}`}
                          onClick={() => handleRemoveRow(idx)}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-[8px] text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--bad-fg)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="truncate font-medium text-[var(--foreground)]">
                          {row.name}
                        </div>
                        <div className="text-[12px] text-[var(--muted-foreground)]">
                          {row.quantity}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Grocery match */}
                  <div className="min-w-0">
                    <div className="truncate text-[var(--foreground)]">
                      {row.item}
                    </div>
                    <div className="truncate text-[12px] text-[var(--muted-foreground)]">
                      {row.store}
                    </div>
                  </div>

                  {/* Pack used (6 px bar + %) */}
                  <div className="flex items-center gap-3">
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--muted)]"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-[var(--primary)]"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <span className="w-10 text-right text-[12px] tabular-nums text-[var(--muted-foreground)]">
                      {rawPct}%
                    </span>
                  </div>

                  {/* Portion */}
                  <div
                    className={`text-right tabular-nums ${
                      basis === "portion"
                        ? "font-semibold"
                        : "font-normal text-[var(--muted-foreground)]"
                    }`}
                    style={basis === "portion" ? { color: tokens.fg } : undefined}
                  >
                    {formatUsd(row.portionPrice)}
                  </div>

                  {/* Full pack */}
                  <div
                    className={`text-right tabular-nums ${
                      basis === "full"
                        ? "font-semibold"
                        : "font-normal text-[var(--muted-foreground)]"
                    }`}
                    style={basis === "full" ? { color: tokens.fg } : undefined}
                  >
                    {formatUsd(row.packPrice)}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer row */}
          <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,2.2fr)_minmax(0,1.6fr)_96px_96px] items-center gap-4 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-[14px] text-[14px]">
            <div className="col-span-3 font-medium text-[var(--foreground)]">
              Total comparable grocery cost · {servings}{" "}
              {servings === 1 ? "serving" : "servings"}
            </div>
            <div
              className={`text-right tabular-nums ${
                basis === "portion"
                  ? "font-semibold"
                  : "font-normal text-[var(--muted-foreground)]"
              }`}
              style={basis === "portion" ? { color: tokens.fg } : undefined}
            >
              {formatUsd(portionTotal)}
            </div>
            <div
              className={`text-right tabular-nums ${
                basis === "full"
                  ? "font-semibold"
                  : "font-normal text-[var(--muted-foreground)]"
              }`}
              style={basis === "full" ? { color: tokens.fg } : undefined}
            >
              {formatUsd(packTotal)}
            </div>
          </div>
        </div>
      </div>

      {/* Telemetry Footer showing exact AI model / OCR analyzer & pricing sources */}
      {(meal.analyzerUsed || (meal.pricingSources && meal.pricingSources.length > 0)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-[12px] text-[var(--muted-foreground)]">
          {meal.analyzerUsed && (
            <span>
              Analyzer: <strong className="font-medium text-[var(--foreground)]">{meal.analyzerUsed}</strong>
            </span>
          )}
          {meal.pricingSources && meal.pricingSources.length > 0 && (
            <span>Sources: {meal.pricingSources.join(" · ")}</span>
          )}
        </div>
      )}
    </section>
  );
}
