import { ValueEvaluationResult } from "./types";

export type Verdict = "good" | "ok" | "bad";
export type CostBasis = "portion" | "full";

export interface IngredientRow {
  id: string;
  name: string;
  quantity: string;
  numericQuantity?: number;
  unit?: string;
  store: string;
  item: string;
  portionPrice: number;
  packPrice: number;
}

export interface Meal {
  id: string;
  title: string;
  subtitle: string;
  analyzerUsed?: string;
  pricingSources?: string[];
  rows: IngredientRow[];
}

export interface ComputedMealMetrics {
  perMeal: number;
  perServing: number;
  portionTotal: number;
  packTotal: number;
  cost: number;
  costPerServing: number;
  ratio: number;
  share: number;
  markup: number;
  gaugePos: number;
  verdict: Verdict;
  verdictBadgeText: "GOOD VALUE" | "OK VALUE" | "BAD VALUE";
  headline: string;
  description: string;
}

export const verdictOf = (ratio: number): Verdict =>
  ratio < 2.0 ? "good" : ratio < 3.5 ? "ok" : "bad";

export function verdictBadgeLabel(v: Verdict): "GOOD VALUE" | "OK VALUE" | "BAD VALUE" {
  if (v === "good") return "GOOD VALUE";
  if (v === "ok") return "OK VALUE";
  return "BAD VALUE";
}

export function verdictHeadline(v: Verdict): string {
  if (v === "good") return "Low convenience markup, strong meal kit value.";
  if (v === "ok") return "Moderate convenience premium, fair if it saves a store trip.";
  return "High markup, you are paying well above ingredient cost.";
}

export function verdictTokens(v: Verdict) {
  if (v === "good") {
    return {
      fg: "var(--good-fg)",
      bg: "var(--good-bg)",
      border: "var(--good-border)",
      solid: "var(--good-solid)",
      dot: "var(--good-dot)",
    };
  }
  if (v === "ok") {
    return {
      fg: "var(--ok-fg)",
      bg: "var(--ok-bg)",
      border: "var(--ok-border)",
      solid: "var(--ok-solid)",
      dot: "var(--ok-dot)",
    };
  }
  return {
    fg: "var(--bad-fg)",
    bg: "var(--bad-bg)",
    border: "var(--bad-border)",
    solid: "var(--bad-solid)",
    dot: "var(--bad-dot)",
  };
}

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatSignedUsd(amount: number): string {
  const sign = amount >= 0 ? "+" : "-";
  return `${sign}$${Math.abs(amount).toFixed(2)}`;
}

export function computeMealMetrics(params: {
  meal: Meal;
  weeklyCost: number;
  mealsPerWeek: number;
  servings: number;
  basis: CostBasis;
}): ComputedMealMetrics {
  const { meal, weeklyCost, mealsPerWeek, servings, basis } = params;
  const safeMealsPerWk = Math.max(1, mealsPerWeek);
  const safeServings = Math.max(1, servings);

  const perMeal = weeklyCost / safeMealsPerWk;
  const perServing = perMeal / safeServings;

  const portionTotal = meal.rows.reduce((s, r) => s + r.portionPrice, 0);
  const packTotal = meal.rows.reduce((s, r) => s + r.packPrice, 0);

  const cost = basis === "full" ? packTotal : portionTotal;
  const safeCost = Math.max(0.01, cost);
  const costPerServing = safeCost / safeServings;

  const ratio = perMeal / safeCost;
  const share = perMeal > 0 ? cost / perMeal : 0;
  const markup = perMeal - cost;
  const gaugePos = Math.min(0.97, Math.max(0.03, (ratio - 0.8) / 3.7));
  const verdict = verdictOf(ratio);

  const basisPhrase =
    basis === "full" ? "if you buy every full pack" : "for the portions used";

  return {
    perMeal,
    perServing,
    portionTotal,
    packTotal,
    cost,
    costPerServing,
    ratio,
    share,
    markup,
    gaugePos,
    verdict,
    verdictBadgeText: verdictBadgeLabel(verdict),
    headline: verdictHeadline(verdict),
    description: `Comparable ingredients cost ${formatUsd(
      cost
    )} at the store ${basisPhrase} vs. ${formatUsd(perMeal)} on your plan.`,
  };
}

export function mapEvaluationToMeal(ev: ValueEvaluationResult, index: number): Meal {
  return {
    id: `eval-${index}-${ev.meal.mealTitle}`,
    title: ev.meal.mealTitle,
    subtitle: ev.meal.subtitle || "",
    analyzerUsed: ev.infrastructureUsed?.analyzer,
    pricingSources: ev.infrastructureUsed?.pricingSources,
    rows: ev.pricedIngredients.map((ing, rIdx) => ({
      id: ing.id || `row-${index}-${rIdx}`,
      name: ing.name,
      quantity: `${ing.quantity} ${ing.unit}`.trim(),
      numericQuantity: ing.quantity,
      unit: ing.unit,
      store: ing.matchedProduct.storeName,
      item: `${ing.matchedProduct.title} · ${ing.matchedProduct.packageSizeText}`,
      portionPrice: ing.proRatedCost,
      packPrice: ing.fullPackageCost,
    })),
  };
}
