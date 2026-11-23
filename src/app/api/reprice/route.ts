import { NextRequest, NextResponse } from "next/server";
import { evaluateMealValue } from "@/lib/pricing-engine";
import {
  ApiKeysOverride,
  ExtractedMeal,
  MealServiceName,
  StoreTier,
} from "@/lib/types";

export const runtime = "nodejs";

interface RepriceBody {
  meal: ExtractedMeal;
  service: MealServiceName;
  weeklyCost: number;
  mealsPerWeek: number;
  servingsPerMeal: number;
  storeTier: StoreTier;
  zipCode?: string;
  analyzerLabel?: string;
  keys?: ApiKeysOverride;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RepriceBody;
    if (!body.meal || !Array.isArray(body.meal.ingredients)) {
      return NextResponse.json({ error: "Invalid meal payload." }, { status: 400 });
    }

    const evaluation = await evaluateMealValue({
      meal: body.meal,
      service: body.service || "HelloFresh",
      weeklyCost: Number(body.weeklyCost) || 69.99,
      mealsPerWeek: Number(body.mealsPerWeek) || 3,
      servingsPerMeal: Number(body.servingsPerMeal) || 2,
      storeTier: body.storeTier || "average",
      zipCode: body.zipCode,
      analyzerLabel: body.analyzerLabel || "Interactive Ingredient Editor",
      keys: body.keys,
    });

    return NextResponse.json(evaluation);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to reprice meal";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
