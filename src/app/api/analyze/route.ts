import { NextRequest, NextResponse } from "next/server";
import {
  analyzeMultipleMealsWithAI,
  parseMealTextLocal,
  parseMultipleMealsFromText,
} from "@/lib/meal-analyzer";
import { filterCleanOcrLines } from "@/lib/ocr-utils";
import { evaluateMealValue } from "@/lib/pricing-engine";
import {
  ApiKeysOverride,
  ExtractedMeal,
  MealServiceName,
  StoreTier,
  ValueEvaluationResult,
} from "@/lib/types";

export const runtime = "nodejs";

interface ScreenshotInput {
  imageBase64?: string;
  imageMimeType?: string;
  cardOcrBlocks?: string[]; // Clean OCR text per detected card inside this screenshot
}

interface AnalyzeRequestBody {
  mealText?: string;
  ocrText?: string;
  imageBase64?: string;
  imageMimeType?: string;
  screenshots?: ScreenshotInput[];
  requireCloudAiOnly?: boolean;
  service: MealServiceName;
  weeklyCost: number;
  mealsPerWeek: number;
  servingsPerMeal: number;
  storeTier: StoreTier;
  zipCode?: string;
  keys?: ApiKeysOverride;
}

/**
 * Checks whether multiple OCR card blocks from a single screenshot are actually
 * multi-column ingredient lists of ONE recipe (rather than separate meal cards).
 */
function mergeIfIngredientColumnsOfOneRecipe(
  cardTexts: string[],
  servingsPerMeal: number
): ExtractedMeal[] {
  if (cardTexts.length <= 1) {
    return cardTexts
      .filter((t) => t.trim().length > 0)
      .map((t) => parseMealTextLocal(t, servingsPerMeal, "tesseract-ocr"));
  }

  const parsedCards = cardTexts
    .filter((t) => t.trim().length > 0)
    .map((t) => ({
      raw: t,
      meal: parseMealTextLocal(t, servingsPerMeal, "tesseract-ocr"),
    }));

  // If multiple columns lack a real dish title or consist purely of explicit qty+unit ingredients without separate titles, merge them
  const untitledExplicitCols = parsedCards.filter(
    (c) =>
      c.meal.mealTitle === "Evaluated Meal Kit Recipe" &&
      !c.meal.ingredients.some((i) => i.inferredFromTitle)
  );
  if (untitledExplicitCols.length >= 1 && parsedCards.every((c) => !c.meal.ingredients.some((i) => i.inferredFromTitle))) {
    return [parseMealTextLocal(cardTexts.join("\n"), servingsPerMeal, "tesseract-ocr")];
  }

  return parsedCards
    .map((c) => c.meal)
    .filter((m) => m.mealTitle !== "Evaluated Meal Kit Recipe" || parsedCards.length === 1);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AnalyzeRequestBody;
    const weeklyCost = Number(body.weeklyCost);
    const mealsPerWeek = Number(body.mealsPerWeek || 3);
    const servingsPerMeal = Number(body.servingsPerMeal || 2);
    const storeTier: StoreTier = body.storeTier || "average";

    if (!Number.isFinite(weeklyCost) || weeklyCost <= 0) {
      return NextResponse.json(
        { error: "Please enter a valid weekly meal plan cost greater than $0." },
        { status: 400 }
      );
    }

    // Normalize legacy single-image or multi-screenshot array (up to 10 screenshots)
    const normalizedScreenshots: ScreenshotInput[] = (
      body.screenshots && body.screenshots.length > 0
        ? body.screenshots
        : body.imageBase64 || body.ocrText
        ? [
            {
              imageBase64: body.imageBase64,
              imageMimeType: body.imageMimeType,
              cardOcrBlocks: body.ocrText ? [body.ocrText] : undefined,
            },
          ]
        : []
    ).slice(0, 10);

    const hasScreenshots = normalizedScreenshots.length > 0;
    const pastedText = (body.mealText || "").trim();

    if (!pastedText && !hasScreenshots) {
      return NextResponse.json(
        {
          error:
            "Please paste meal details or upload up to 10 screenshots of your meals.",
        },
        { status: 400 }
      );
    }

    // 1. Try Configured Multimodal Vision / Structured AI (Gemini, ChatGPT / OpenAI, or Claude)
    const aiImages = normalizedScreenshots
      .filter((s) => Boolean(s.imageBase64))
      .map((s) => ({
        imageBase64: s.imageBase64!,
        imageMimeType: s.imageMimeType || "image/jpeg",
      }));

    const aiOutcome = await analyzeMultipleMealsWithAI({
      text: pastedText || undefined,
      images: aiImages.length > 0 ? aiImages : undefined,
      targetServings: servingsPerMeal,
      keys: body.keys,
    });

    let extractedMeals: ExtractedMeal[] | null = aiOutcome?.meals || null;
    let analyzerLabel = aiOutcome?.analyzerLabel || "";
    const aiWarning = aiOutcome?.aiWarning;

    // If client asked for Cloud Vision first so it can run multi-card Canvas OCR splitting locally on AI failure:
    if ((!extractedMeals || extractedMeals.length === 0) && body.requireCloudAiOnly) {
      return NextResponse.json({
        aiFallbackRequired: true,
        aiWarning:
          aiWarning ||
          "Cloud Vision AI could not process the screenshot — falling back to local multi-card OCR.",
      });
    }

    // 2. Local Multi-Card OCR + Culinary NLP Fallback
    if (!extractedMeals || extractedMeals.length === 0) {
      extractedMeals = [];

      if (hasScreenshots) {
        for (const shot of normalizedScreenshots) {
          let cardBlocks = (shot.cardOcrBlocks || []).filter((b) => b.trim().length > 0);

          // Server-side Tesseract fallback if raw image was posted directly without client OCR blocks
          if (cardBlocks.length === 0 && shot.imageBase64) {
            try {
              const { createWorker } = await import("tesseract.js");
              const cleanB64 = shot.imageBase64.replace(/^data:[^;]+;base64,/, "");
              const buf = Buffer.from(cleanB64, "base64");
              const worker = await createWorker("eng");
              const res = await worker.recognize(buf, {}, { blocks: true });
              await worker.terminate();

              const lines: Array<{ text: string; confidence: number }> = [];
              for (const blk of res.data.blocks || []) {
                for (const par of blk.paragraphs || []) {
                  for (const ln of par.lines || []) {
                    lines.push({ text: ln.text, confidence: ln.confidence });
                  }
                }
              }
              const cleaned = filterCleanOcrLines(lines);
              if (cleaned.length > 0) {
                cardBlocks = [cleaned.join("\n")];
              }
            } catch {
              // Handled below if empty
            }
          }

          if (cardBlocks.length > 0) {
            const mealsFromShot = mergeIfIngredientColumnsOfOneRecipe(
              cardBlocks,
              servingsPerMeal
            );
            extractedMeals.push(...mealsFromShot);
          }
        }
        analyzerLabel = "Multi-Card Vision Splitter + Tesseract OCR + Culinary NLP";
      }

      if (pastedText) {
        const textMeals = parseMultipleMealsFromText(
          pastedText,
          servingsPerMeal,
          "culinary-nlp"
        );
        extractedMeals.push(...textMeals);
        if (!analyzerLabel) {
          analyzerLabel = "Culinary NLP & Portion Decomposer";
        }
      }
    }

    if (!extractedMeals || extractedMeals.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not detect readable meal titles or ingredients from the uploaded screenshot(s). Try a clearer crop, paste the meal text, or add a free Gemini API key in API Keys.",
        },
        { status: 422 }
      );
    }

    // Evaluate every detected meal in parallel!
    const evaluations: ValueEvaluationResult[] = await Promise.all(
      extractedMeals.map((meal) => {
        const activeService: MealServiceName =
          body.service && body.service !== "Other"
            ? body.service
            : meal.detectedService || body.service || "HelloFresh";

        return evaluateMealValue({
          meal,
          service: activeService,
          weeklyCost,
          mealsPerWeek,
          servingsPerMeal,
          storeTier,
          zipCode: body.zipCode,
          analyzerLabel,
          keys: body.keys,
        });
      })
    );

    // Return both `evaluations` array (for multi-meal tabs) AND top-level first evaluation fields for backwards compatibility
    return NextResponse.json({
      ...evaluations[0],
      evaluations,
      totalMealsDetected: evaluations.length,
      aiWarning,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected analysis error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
