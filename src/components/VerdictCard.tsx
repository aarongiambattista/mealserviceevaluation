"use client";

import React from "react";
import { MealServiceName } from "@/lib/types";
import {
  CostBasis,
  Meal,
  computeMealMetrics,
  formatSignedUsd,
  formatUsd,
  verdictTokens,
} from "@/lib/value";

export function VerdictCard({
  meals,
  activeIndex,
  onSelectIndex,
  service,
  weeklyCost,
  mealsPerWeek,
  servings,
  basis,
  onChangeBasis,
}: {
  meals: Meal[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  service: MealServiceName;
  weeklyCost: number;
  mealsPerWeek: number;
  servings: number;
  basis: CostBasis;
  onChangeBasis: (b: CostBasis) => void;
}) {
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  const allMetrics = React.useMemo(
    () =>
      meals.map((meal) =>
        computeMealMetrics({
          meal,
          weeklyCost,
          mealsPerWeek,
          servings,
          basis,
        })
      ),
    [meals, weeklyCost, mealsPerWeek, servings, basis]
  );

  const safeIdx = Math.min(activeIndex, Math.max(0, meals.length - 1));
  const activeMeal = meals[safeIdx];
  const activeMetrics = allMetrics[safeIdx];
  const tokens = verdictTokens(activeMetrics.verdict);

  const totalGroceryAcrossMeals = allMetrics.reduce((s, m) => s + m.cost, 0);
  const totalServiceAcrossMeals = allMetrics.reduce((s, m) => s + m.perMeal, 0);
  const avgRatio =
    totalGroceryAcrossMeals > 0
      ? totalServiceAcrossMeals / totalGroceryAcrossMeals
      : 0;

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (meals.length <= 1) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = (idx + 1) % meals.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (idx - 1 + meals.length) % meals.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = meals.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      onSelectIndex(nextIdx);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section
      aria-label="Meal value verdict"
      className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]"
    >
      {/* TOP STRIP */}
      <div
        className={`border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 ${
          meals.length > 1 ? "pt-3" : "py-3"
        }`}
      >
        <div
          className={`flex flex-wrap items-center justify-between gap-2 text-[12px] ${
            meals.length > 1 ? "mb-2.5" : ""
          }`}
        >
          <span className="font-semibold tracking-wider text-[var(--muted-foreground)] uppercase">
            {meals.length} {meals.length === 1 ? "meal" : "meals"} evaluated
          </span>
          {meals.length > 1 && (
            <span className="tabular-nums text-[var(--muted-foreground)]">
              All {meals.length}:{" "}
              <strong className="font-semibold text-[var(--foreground)]">
                {formatUsd(totalGroceryAcrossMeals)}
              </strong>{" "}
              grocery vs.{" "}
              <strong className="font-semibold text-[var(--foreground)]">
                {formatUsd(totalServiceAcrossMeals)}
              </strong>{" "}
              service ({avgRatio.toFixed(2)}x avg)
            </span>
          )}
        </div>

        {meals.length > 1 && (
          <div
            role="tablist"
            aria-label="Evaluated meals"
            className="-mb-px flex flex-wrap gap-1.5"
          >
            {meals.map((m, idx) => {
              const mMetrics = allMetrics[idx];
              const mTokens = verdictTokens(mMetrics.verdict);
              const isSelected = idx === safeIdx;

              return (
                <button
                  key={m.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  role="tab"
                  id={`meal-tab-${idx}`}
                  aria-selected={isSelected}
                  aria-controls={`meal-panel-${idx}`}
                  tabIndex={isSelected ? 0 : -1}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`flex min-h-11 min-w-0 flex-1 basis-[200px] items-center justify-between gap-2 rounded-t-[10px] border px-3.5 py-2 text-left text-[14px] transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                    isSelected
                      ? "border-[var(--border)] border-b-[var(--background)] bg-[var(--background)] font-semibold text-[var(--foreground)]"
                      : "border-transparent bg-transparent font-medium text-[var(--muted-foreground)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: mTokens.dot }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {idx + 1}. {m.title}
                    </span>
                  </span>
                  <span
                    className="shrink-0 rounded-md px-2 py-0.5 text-[12px] font-semibold tabular-nums"
                    style={{
                      backgroundColor: mTokens.bg,
                      color: mTokens.fg,
                    }}
                  >
                    {mMetrics.ratio.toFixed(2)}x
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BODY */}
      <div
        id={`meal-panel-${safeIdx}`}
        role="tabpanel"
        aria-labelledby={meals.length > 1 ? `meal-tab-${safeIdx}` : undefined}
        className="space-y-5 p-5 sm:p-6"
      >
        {/* 1. Header row */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                data-testid="verdict-badge"
                className="inline-flex items-center rounded-md px-2.5 py-1 text-[12px] font-semibold tracking-wide text-white"
                style={{ backgroundColor: tokens.solid }}
              >
                {activeMetrics.verdictBadgeText}
              </span>
              <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 py-1 text-[12px] font-medium text-[var(--muted-foreground)]">
                {service} · {servings} {servings === 1 ? "serving" : "servings"}
              </span>
            </div>

            <h2 className="text-[24px] leading-tight font-bold tracking-tight text-[var(--foreground)]">
              {activeMeal.title}
            </h2>
            {activeMeal.subtitle && (
              <p className="text-[14px] text-[var(--muted-foreground)]">
                {activeMeal.subtitle}
              </p>
            )}
          </div>

          {/* Segmented Control: Portioned value | Full-pack checkout */}
          <div
            role="group"
            aria-label="Grocery cost comparison basis"
            className="inline-flex shrink-0 rounded-[10px] bg-[var(--muted)] p-1"
          >
            <button
              type="button"
              aria-pressed={basis === "portion"}
              onClick={() => onChangeBasis("portion")}
              className={`min-h-11 rounded-[8px] px-3.5 text-[14px] font-medium transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                basis === "portion"
                  ? "bg-[var(--background)] text-[var(--foreground)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Portioned value
            </button>
            <button
              type="button"
              aria-pressed={basis === "full"}
              onClick={() => onChangeBasis("full")}
              className={`min-h-11 rounded-[8px] px-3.5 text-[14px] font-medium transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                basis === "full"
                  ? "bg-[var(--background)] text-[var(--foreground)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Full-pack checkout
            </button>
          </div>
        </div>

        {/* 2. Ratio hero */}
        <div
          className="rounded-xl border p-5"
          style={{
            backgroundColor: tokens.bg,
            borderColor: tokens.border,
          }}
        >
          <div className="flex flex-wrap items-center gap-6">
            <div className="shrink-0">
              <div
                className="text-[56px] leading-none font-bold tracking-tight tabular-nums"
                style={{ color: tokens.fg }}
              >
                {activeMetrics.ratio.toFixed(2)}x
              </div>
              <div className="mt-1.5 text-[12px] font-medium text-[var(--muted-foreground)]">
                service &divide; grocery cost
              </div>
            </div>

            <div className="min-w-[240px] flex-1 space-y-3">
              <div className="space-y-1">
                <p className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
                  {activeMetrics.headline}
                </p>
                <p className="text-[14px] leading-relaxed text-[var(--muted-foreground)]">
                  {activeMetrics.description}
                </p>
              </div>

              {/* 3. Gauge */}
              <div className="pt-1">
                <div className="relative h-3 w-full">
                  <div className="flex h-full w-full overflow-hidden rounded-full">
                    <div
                      className="h-full bg-[#10b981]"
                      style={{ width: "31.7%" }}
                    />
                    <div
                      className="h-full bg-[#f59e0b]"
                      style={{ width: "33.3%" }}
                    />
                    <div className="h-full flex-1 bg-[#f43f5e]" />
                  </div>
                  <div
                    role="img"
                    aria-label={`Ratio ${activeMetrics.ratio.toFixed(2)}x, ${activeMetrics.verdict} value`}
                    className="absolute top-1/2 h-5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border-2 border-white bg-[#09090b]"
                    style={{ left: `${activeMetrics.gaugePos * 100}%` }}
                  />
                </div>
                <div className="relative mt-1.5 h-4 text-[12px] tabular-nums text-[var(--muted-foreground)]">
                  <span className="absolute left-0">0.8x</span>
                  <span
                    className="absolute -translate-x-1/2"
                    style={{ left: "31.7%" }}
                  >
                    1.75x
                  </span>
                  <span
                    className="absolute -translate-x-1/2"
                    style={{ left: "65%" }}
                  >
                    2.75x
                  </span>
                  <span className="absolute right-0">3.8x+</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Four metric tiles */}
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="text-[12px] font-medium text-[var(--muted-foreground)]">
              Service meal
            </div>
            <div className="mt-1 text-[24px] leading-tight font-bold tracking-tight tabular-nums text-[var(--foreground)]">
              {formatUsd(activeMetrics.perMeal)}
            </div>
            <div className="mt-0.5 text-[12px] tabular-nums text-[var(--muted-foreground)]">
              {formatUsd(activeMetrics.perServing)} / serving
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="text-[12px] font-medium text-[var(--muted-foreground)]">
              Grocery cost
            </div>
            <div
              className="mt-1 text-[24px] leading-tight font-bold tracking-tight tabular-nums"
              style={{ color: tokens.fg }}
            >
              {formatUsd(activeMetrics.cost)}
            </div>
            <div className="mt-0.5 text-[12px] tabular-nums text-[var(--muted-foreground)]">
              {formatUsd(activeMetrics.costPerServing)} / serving
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="text-[12px] font-medium text-[var(--muted-foreground)]">
              Ingredient share
            </div>
            <div className="mt-1 text-[24px] leading-tight font-bold tracking-tight tabular-nums text-[var(--foreground)]">
              {Math.round(activeMetrics.share * 100)}%
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
              grocery &divide; service
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
            <div className="text-[12px] font-medium text-[var(--muted-foreground)]">
              Kit markup / meal
            </div>
            <div className="mt-1 text-[24px] leading-tight font-bold tracking-tight tabular-nums text-[var(--foreground)]">
              {formatSignedUsd(activeMetrics.markup)}
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--muted-foreground)]">
              {activeMetrics.markup >= 0 ? "above store cost" : "below store cost"}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
