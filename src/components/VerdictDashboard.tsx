"use client";

import React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Info,
  Plus,
  RefreshCw,
  Scale,
  ShoppingBasket,
  Sparkles,
  Store,
  ThumbsDown,
  Trash2,
  TrendingDown,
} from "lucide-react";
import {
  ExtractedIngredient,
  PricedIngredient,
  ValueEvaluationResult,
  ValueRating,
} from "@/lib/types";

const RATING_STYLES: Record<
  ValueRating,
  {
    badgeBg: string;
    cardBorder: string;
    cardGradient: string;
    accentText: string;
    tabDot: string;
    tabPill: string;
    icon: React.ReactNode;
  }
> = {
  good: {
    badgeBg: "bg-emerald-600 text-white",
    cardBorder: "border-emerald-300",
    cardGradient: "from-emerald-50/90 via-white to-teal-50/50",
    accentText: "text-emerald-800",
    tabDot: "bg-emerald-500",
    tabPill: "bg-emerald-100 text-emerald-800",
    icon: <CheckCircle2 className="h-6 w-6 text-emerald-600" />,
  },
  ok: {
    badgeBg: "bg-amber-500 text-zinc-950",
    cardBorder: "border-amber-300",
    cardGradient: "from-amber-50/90 via-white to-orange-50/40",
    accentText: "text-amber-900",
    tabDot: "bg-amber-500",
    tabPill: "bg-amber-100 text-amber-900",
    icon: <AlertTriangle className="h-6 w-6 text-amber-600" />,
  },
  bad: {
    badgeBg: "bg-rose-600 text-white",
    cardBorder: "border-rose-300",
    cardGradient: "from-rose-50/90 via-white to-red-50/40",
    accentText: "text-rose-800",
    tabDot: "bg-rose-500",
    tabPill: "bg-rose-100 text-rose-800",
    icon: <ThumbsDown className="h-6 w-6 text-rose-600" />,
  },
};

function computeClientBasisRating(ratio: number): {
  rating: ValueRating;
  label: "Good Value" | "OK Value" | "Bad Value";
} {
  if (ratio <= 1.75) return { rating: "good", label: "Good Value" };
  if (ratio <= 2.75) return { rating: "ok", label: "OK Value" };
  return { rating: "bad", label: "Bad Value" };
}

export function VerdictDashboard({
  result,
  allEvaluations,
  activeTabIndex,
  onSelectTab,
  isRepricing,
  onUpdateIngredients,
}: {
  result: ValueEvaluationResult;
  allEvaluations?: ValueEvaluationResult[];
  activeTabIndex?: number;
  onSelectTab?: (idx: number) => void;
  isRepricing: boolean;
  onUpdateIngredients: (updated: ExtractedIngredient[]) => void;
}) {
  const [basis, setBasis] = React.useState<"prorated" | "fullcart">("prorated");
  const [editing, setEditing] = React.useState(false);
  const [draftIngredients, setDraftIngredients] = React.useState<ExtractedIngredient[]>(
    result.meal.ingredients
  );

  React.useEffect(() => {
    setDraftIngredients(result.meal.ingredients);
    setEditing(false);
  }, [result.meal.ingredients, activeTabIndex]);

  const activeGroceryTotal =
    basis === "prorated"
      ? result.totals.proRatedGroceryCost
      : result.totals.fullCartGroceryCost;
  const activeGroceryPerServing =
    basis === "prorated"
      ? result.totals.proRatedCostPerServing
      : result.totals.fullCartCostPerServing;
  const activeRatio =
    basis === "prorated" ? result.totals.costRatio : result.totals.fullCartRatio;

  const activeVerdictMeta =
    basis === "prorated"
      ? { rating: result.verdict.rating, label: result.verdict.label }
      : computeClientBasisRating(activeRatio);

  const style = RATING_STYLES[activeVerdictMeta.rating];
  const diffPerMeal = Number(
    (result.totals.serviceMealCost - activeGroceryTotal).toFixed(2)
  );

  const gaugePercent = Math.min(
    98,
    Math.max(3, ((activeRatio - 0.8) / (3.8 - 0.8)) * 100)
  );

  const hasMultipleTabs = Boolean(allEvaluations && allEvaluations.length > 1);
  const combinedGroceryPortion = (allEvaluations || []).reduce(
    (s, e) =>
      s +
      (basis === "prorated"
        ? e.totals.proRatedGroceryCost
        : e.totals.fullCartGroceryCost),
    0
  );
  const combinedServiceCost = (allEvaluations || []).reduce(
    (s, e) => s + e.totals.serviceMealCost,
    0
  );
  const combinedRatio =
    combinedGroceryPortion > 0 ? combinedServiceCost / combinedGroceryPortion : 0;

  const handleDraftChange = (
    idx: number,
    field: "name" | "quantity" | "unit",
    val: string
  ) => {
    setDraftIngredients((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        if (field === "quantity") {
          const parsed = parseFloat(val);
          return { ...item, quantity: Number.isFinite(parsed) ? parsed : 0 };
        }
        return { ...item, [field]: val };
      })
    );
  };

  const handleRemoveIngredient = (idx: number) => {
    const next = draftIngredients.filter((_, i) => i !== idx);
    setDraftIngredients(next);
    if (!editing) {
      onUpdateIngredients(next);
    }
  };

  const handleAddIngredient = () => {
    setEditing(true);
    setDraftIngredients((prev) => [
      ...prev,
      {
        id: `custom-${Date.now()}`,
        rawText: "4 oz Ingredient",
        name: "Fresh Mushrooms",
        quantity: 4,
        unit: "oz",
        category: "produce",
      },
    ]);
  };

  const applyEdits = () => {
    const cleaned = draftIngredients.filter(
      (i) => i.name.trim().length > 0 && i.quantity > 0
    );
    setEditing(false);
    onUpdateIngredients(cleaned);
  };

  return (
    <div className="space-y-5">
      <div
        className={`overflow-hidden rounded-2xl border-2 ${style.cardBorder} bg-gradient-to-br ${style.cardGradient} shadow-sm transition-all`}
      >
        {hasMultipleTabs && allEvaluations && (
          <div className="border-b border-zinc-200/90 bg-zinc-100/90 px-3 pt-2.5 sm:px-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-zinc-600">
              <span className="font-bold tracking-wide text-zinc-700 uppercase">
                {allEvaluations.length} Meals Evaluated
              </span>
              <span>
                All {allEvaluations.length} Meals:{" "}
                <strong className="text-emerald-700">
                  ${combinedGroceryPortion.toFixed(2)}
                </strong>{" "}
                grocery vs.{" "}
                <strong className="text-zinc-900">
                  ${combinedServiceCost.toFixed(2)}
                </strong>{" "}
                service ({combinedRatio.toFixed(2)}x avg)
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Evaluated Meal Tabs"
              className="-mb-[1px] flex flex-wrap gap-1.5 sm:gap-2"
            >
              {allEvaluations.map((ev, idx) => {
                const isActive = idx === (activeTabIndex ?? 0);
                const evRatio =
                  basis === "prorated"
                    ? ev.totals.costRatio
                    : ev.totals.fullCartRatio;
                const evRating =
                  basis === "prorated"
                    ? ev.verdict.rating
                    : computeClientBasisRating(evRatio).rating;
                const tabStyle = RATING_STYLES[evRating];

                return (
                  <button
                    key={`${ev.meal.mealTitle}-${idx}`}
                    role="tab"
                    aria-selected={isActive}
                    type="button"
                    onClick={() => onSelectTab?.(idx)}
                    className={`group flex min-w-0 flex-1 basis-[180px] items-center justify-between gap-2 rounded-t-xl border px-3 py-2.5 text-left text-xs transition sm:px-3.5 ${
                      isActive
                        ? "border-zinc-300 border-b-white bg-white font-bold text-zinc-950 shadow-2xs"
                        : "border-transparent bg-zinc-200/65 font-medium text-zinc-600 hover:bg-zinc-200/95 hover:text-zinc-900"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${tabStyle.tabDot}`}
                      />
                      <span className="truncate">
                        {idx + 1}. {ev.meal.mealTitle}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${tabStyle.tabPill}`}
                    >
                      {evRatio.toFixed(2)}x
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-wide uppercase shadow-xs sm:text-sm ${style.badgeBg}`}
                >
                  {activeVerdictMeta.label}
                </span>
                <span className="rounded-full border border-zinc-200 bg-white/90 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
                  {result.plan.service} • {result.plan.servingsPerMeal} Servings
                </span>
                <span className="rounded-full border border-zinc-200 bg-white/90 px-2.5 py-0.5 text-xs font-medium text-zinc-600">
                  {activeRatio.toFixed(2)}x Grocery Cost
                </span>
              </div>

              <h2 className="pt-1 text-xl font-bold tracking-tight text-zinc-900 sm:text-2xl">
                {result.meal.mealTitle}
              </h2>
              {result.meal.subtitle && (
                <p className="text-sm font-medium text-zinc-600">
                  {result.meal.subtitle}
                </p>
              )}
            </div>

            <div className="inline-flex shrink-0 rounded-xl border border-zinc-200 bg-white/90 p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setBasis("prorated")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  basis === "prorated"
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Portioned Value
              </button>
              <button
                type="button"
                onClick={() => setBasis("fullcart")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  basis === "fullcart"
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                Full-Pack Checkout
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-xl border border-zinc-200/80 bg-white/85 p-3.5 sm:p-4">
            <div className="mt-0.5 shrink-0">{style.icon}</div>
            <div className="space-y-1 text-sm">
              <p className={`font-semibold ${style.accentText}`}>
                {basis === "prorated"
                  ? result.verdict.headline
                  : activeRatio <= 1.0
                  ? `${result.plan.service} ($${result.totals.serviceMealCost.toFixed(2)}) costs LESS at checkout than buying every full grocery package ($${result.totals.fullCartGroceryCost.toFixed(2)})!`
                  : `Full-package store checkout is $${result.totals.fullCartGroceryCost.toFixed(2)} (${activeRatio.toFixed(2)}x ratio), and leaves you extra pantry ingredients.`}
              </p>
              <p className="leading-relaxed text-zinc-600">
                {basis === "prorated"
                  ? result.verdict.explanation
                  : result.verdict.fullCartNote}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-zinc-600 sm:text-xs">
              <span>0.8x (Beats Store)</span>
              <span>1.75x Threshold</span>
              <span>2.75x Threshold</span>
              <span>3.8x+ (Heavy Markup)</span>
            </div>
            <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-zinc-200">
              <div className="absolute inset-y-0 left-0 w-[32%] bg-emerald-500" />
              <div className="absolute inset-y-0 left-[32%] w-[33%] bg-amber-400" />
              <div className="absolute inset-y-0 left-[65%] right-0 bg-rose-500" />
              <div
                className="absolute top-1/2 h-5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-white bg-zinc-950 shadow-md transition-all duration-300"
                style={{ left: `${gaugePercent}%` }}
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-zinc-200/90 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <DollarSign className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <span className="truncate">{result.plan.service} Meal</span>
              </div>
              <div className="mt-1 text-lg font-bold text-zinc-900 sm:text-xl">
                ${result.totals.serviceMealCost.toFixed(2)}
              </div>
              <div className="text-xs text-zinc-500">
                ${result.totals.serviceCostPerServing.toFixed(2)} / serving
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <ShoppingBasket className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span className="truncate">
                  {basis === "prorated" ? "Grocery Portion Cost" : "Full-Pack Cart Cost"}
                </span>
              </div>
              <div className="mt-1 text-lg font-bold text-emerald-700 sm:text-xl">
                ${activeGroceryTotal.toFixed(2)}
              </div>
              <div className="text-xs text-zinc-500">
                ${activeGroceryPerServing.toFixed(2)} / serving
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <Scale className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                <span className="truncate">Service / Grocery Ratio</span>
              </div>
              <div className="mt-1 text-lg font-bold text-zinc-900 sm:text-xl">
                {activeRatio.toFixed(2)}x
              </div>
              <div className="text-xs text-zinc-500">
                {Math.round(
                  (activeGroceryTotal / Math.max(0.5, result.totals.serviceMealCost)) * 100
                )}
                % ingredient share
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <TrendingDown className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span className="truncate">
                  {diffPerMeal >= 0 ? "Kit Markup / Meal" : "Kit Savings / Meal"}
                </span>
              </div>
              <div className="mt-1 text-lg font-bold text-zinc-900 sm:text-xl">
                {diffPerMeal >= 0
                  ? `+$${diffPerMeal.toFixed(2)}`
                  : `-$${Math.abs(diffPerMeal).toFixed(2)}`}
              </div>
              <div className="text-xs text-zinc-500">vs. store cost</div>
            </div>
          </div>
        </div>
      </div>

      {result.meal.notes && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <span className="font-semibold">Portion Note: </span>
            {result.meal.notes}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-4 py-4 sm:px-6">
          <div>
            <h3 className="text-base font-bold text-zinc-900">
              Comparable Grocery Store Ingredient Breakdown
            </h3>
            <p className="text-xs text-zinc-500">
              Matched {result.pricedIngredients.length} meal ingredients against online supermarket pack sizes &amp; unit prices.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAddIngredient}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </button>
            {editing ? (
              <button
                type="button"
                disabled={isRepricing}
                onClick={applyEdits}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRepricing ? "animate-spin" : ""}`} />
                Recalculate Costs
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
              >
                Edit Quantities
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                <th className="px-4 py-3 sm:px-6">Meal Ingredient</th>
                <th className="px-4 py-3">Comparable Grocery Item</th>
                <th className="px-4 py-3">Pack Used</th>
                <th className="px-4 py-3 text-right">Portion Cost</th>
                <th className="px-4 py-3 text-right sm:px-6">Full Pack</th>
                <th className="w-10 px-2 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {(editing ? draftIngredients : result.pricedIngredients).map((item, idx) => {
                const priced = result.pricedIngredients[idx] as PricedIngredient | undefined;
                const usedPct = priced
                  ? Math.min(100, Math.round(priced.portionFractionUsed * 100))
                  : 50;

                return (
                  <tr key={item.id || idx} className="hover:bg-zinc-50/60">
                    <td className="px-4 py-3 align-middle sm:px-6">
                      {editing ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="number"
                            step="0.25"
                            min="0.1"
                            value={item.quantity}
                            onChange={(e) =>
                              handleDraftChange(idx, "quantity", e.target.value)
                            }
                            className="w-16 rounded border border-zinc-300 px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            value={item.unit}
                            onChange={(e) => handleDraftChange(idx, "unit", e.target.value)}
                            className="w-16 rounded border border-zinc-300 px-2 py-1 text-xs"
                          />
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => handleDraftChange(idx, "name", e.target.value)}
                            className="min-w-[130px] flex-1 rounded border border-zinc-300 px-2 py-1 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <div className="font-semibold text-zinc-900">{item.name}</div>
                          <div className="text-xs text-zinc-500">
                            {item.quantity} {item.unit}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      {priced ? (
                        <div>
                          <div className="font-medium text-zinc-800">
                            {priced.matchedProduct.title}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                            <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
                              <Store className="h-3 w-3 text-zinc-400" />
                              {priced.matchedProduct.storeName}
                            </span>
                            <span>•</span>
                            <span>{priced.matchedProduct.packageSizeText}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-400">Recalculate to price</span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-middle">
                      {priced && (
                        <div className="w-28 sm:w-36">
                          <div className="text-[11px] font-medium text-zinc-600">
                            {Math.round(priced.portionFractionUsed * 100)}% of pack
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${usedPct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right align-middle font-semibold text-emerald-700">
                      {priced ? `$${priced.proRatedCost.toFixed(2)}` : "—"}
                    </td>

                    <td className="px-4 py-3 text-right align-middle text-zinc-600 sm:px-6">
                      {priced ? `$${priced.fullPackageCost.toFixed(2)}` : "—"}
                    </td>

                    <td className="px-2 py-3 text-right align-middle">
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(idx)}
                        className="rounded p-1 text-zinc-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Remove ingredient"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-zinc-200 bg-zinc-50/90 font-semibold">
                <td colSpan={3} className="px-4 py-3.5 text-xs text-zinc-600 sm:px-6">
                  Total Comparable Grocery Cost ({result.plan.servingsPerMeal} Servings)
                </td>
                <td className="px-4 py-3.5 text-right text-base text-emerald-700">
                  ${result.totals.proRatedGroceryCost.toFixed(2)}
                </td>
                <td className="px-4 py-3.5 text-right text-sm text-zinc-700 sm:px-6">
                  ${result.totals.fullCartGroceryCost.toFixed(2)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/50 px-4 py-2.5 text-[11px] text-zinc-500 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-medium text-zinc-600">
              <Sparkles className="h-3 w-3 text-amber-500" />
              Analyzer: {result.infrastructureUsed.analyzer}
            </span>
            <span>•</span>
            <span>Sources: {result.infrastructureUsed.pricingSources.join(" + ")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
