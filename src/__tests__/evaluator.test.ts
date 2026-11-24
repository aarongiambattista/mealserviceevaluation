import { describe, expect, it, vi } from "vitest";
import { computePortionFraction, matchCatalogItem } from "@/lib/grocery-catalog";
import {
  analyzeMultipleMealsWithAI,
  parseMealTextLocal,
  parseMultipleMealsFromText,
} from "@/lib/meal-analyzer";
import { detectCardRectsFromRgba, filterCleanOcrLines } from "@/lib/ocr-utils";
import { SAMPLE_PRESETS } from "@/lib/presets";
import { computeVerdict, evaluateMealValue } from "@/lib/pricing-engine";
import { REFERENCE_FOUR_MEALS } from "@/lib/sample-data";
import { computeMealMetrics, verdictOf } from "@/lib/value";

describe("Meal Kit Value Analyzer, Multi-Card OCR & Grocery Engine", () => {
  it("parses two-line HelloFresh copy/paste format and unicode fractions", () => {
    const hf = SAMPLE_PRESETS.find((p) => p.id === "hellofresh-chicken")!;
    const meal = parseMealTextLocal(hf.mealText, 2);

    expect(meal.detectedService).toBe("HelloFresh");
    expect(meal.mealTitle).toContain("Crispy Parmesan Chicken");
    expect(meal.ingredients.length).toBeGreaterThanOrEqual(8);

    const chicken = meal.ingredients.find((i) =>
      i.name.toLowerCase().includes("chicken")
    );
    expect(chicken?.quantity).toBe(10);
    expect(chicken?.unit).toBe("ounce");

    const panko = meal.ingredients.find((i) =>
      i.name.toLowerCase().includes("panko")
    );
    expect(panko?.quantity).toBe(0.5);
    expect(panko?.unit).toBe("cup");
  });

  it("filters out food-photo OCR gibberish ('For PA N yt . pg EY vey', 'Ww B') and joins wrapped card titles", () => {
    const noisyOcr = filterCleanOcrLines([
      { text: "For PA N yt . pg EY vey", confidence: 34 },
      { text: "Ww B", confidence: 26 },
      { text: "| GLP-1 SUPPORT | .", confidence: 58 },
      { text: "Pesto Shrimp Linguine with Lemony", confidence: 95 },
      { text: "Panko Topping", confidence: 94 },
      { text: "Balances protein and fiber while limiting fat, sodium,", confidence: 81 },
      { text: "/ 1 in your box (2 servings)", confidence: 48 },
    ]);

    expect(noisyOcr.join("\n")).not.toContain("PA N yt");
    expect(noisyOcr.join("\n")).not.toContain("Ww B");

    const parsed = parseMealTextLocal(noisyOcr.join("\n"), 2, "tesseract-ocr");
    expect(parsed.mealTitle).toBe("Pesto Shrimp Linguine with Lemony Panko Topping");
    expect(parsed.ingredients.some((i) => i.name.toLowerCase().includes("shrimp"))).toBe(true);
    expect(parsed.ingredients.some((i) => i.name.toLowerCase().includes("pesto"))).toBe(true);
    expect(parsed.ingredients.some((i) => i.name.toLowerCase().includes("panko"))).toBe(true);
  });

  it("detects 4 horizontal meal card columns separated by white gutters", () => {
    const width = 800;
    const height = 300;
    const rgba = new Uint8ClampedArray(width * height * 4);
    // Fill background white (250, 250, 250, 255)
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = 250;
      rgba[i * 4 + 1] = 250;
      rgba[i * 4 + 2] = 250;
      rgba[i * 4 + 3] = 255;
    }
    // Paint 4 colored meal card photo regions at top of each card column
    const cardRanges = [
      [10, 190],
      [210, 390],
      [410, 590],
      [610, 790],
    ];
    for (const [x0, x1] of cardRanges) {
      for (let y = 10; y < 160; y++) {
        for (let x = x0; x < x1; x++) {
          const idx = (y * width + x) * 4;
          rgba[idx] = 140;
          rgba[idx + 1] = 85;
          rgba[idx + 2] = 45;
        }
      }
    }

    const rects = detectCardRectsFromRgba(rgba, width, height);
    expect(rects.length).toBe(4);
  });

  it("parses multiple meals from text into separate evaluations", () => {
    const multiText = `
Iranian-Inspired Butternut Squash Stew
with Chickpeas, Heirloom Tomatoes, Basmati Rice
1 in your box (2 servings)
Greek Turkey Grain Bowls with Tzatziki
1 in your box (2 servings)
Braised Pork Sausage & White Beans
with Kale, Pearl Pasta & Parmesan
1 in your box (2 servings)
`;
    const meals = parseMultipleMealsFromText(multiText, 2);
    expect(meals.length).toBe(3);
    expect(meals[0].mealTitle).toContain("Butternut Squash Stew");
    expect(meals[1].mealTitle).toContain("Greek Turkey Grain Bowls");
    expect(meals[2].mealTitle).toContain("Braised Pork Sausage");
  });

  it("computes accurate package portion fractions and value verdicts", async () => {
    const chickenCatalog = matchCatalogItem("Boneless Skinless Chicken Breast");
    const frac = computePortionFraction(10, "oz", chickenCatalog);
    expect(frac.portionFractionUsed).toBeCloseTo(0.625, 2);

    const dinnerly = SAMPLE_PRESETS[0];
    const dinnerlyEval = await evaluateMealValue({
      meal: parseMealTextLocal(dinnerly.mealText, dinnerly.servingsPerMeal),
      service: dinnerly.service,
      weeklyCost: dinnerly.weeklyCost,
      mealsPerWeek: dinnerly.mealsPerWeek,
      servingsPerMeal: dinnerly.servingsPerMeal,
      storeTier: "walmart",
      analyzerLabel: "Test",
    });
    expect(dinnerlyEval.verdict.rating).toBe("good");

    expect(computeVerdict(19, 10, 18, "Dinnerly").rating).toBe("good");
    expect(computeVerdict(20, 10, 22, "HelloFresh").rating).toBe("ok");
    expect(computeVerdict(34.9, 10, 22, "HelloFresh").rating).toBe("ok");
    expect(computeVerdict(35, 10, 20, "Blue Apron").rating).toBe("bad");
  });

  it("routes OpenAI (ChatGPT) and Anthropic (Claude) Vision API keys cleanly", async () => {
    const origFetch = globalThis.fetch;
    try {
      // 1. Mock OpenAI Structured Outputs response
      globalThis.fetch = vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  meals: [
                    {
                      mealTitle: "Seared Duck Breast",
                      subtitle: "with Cherry Pan Sauce",
                      detectedService: "Blue Apron",
                      detectedServings: 2,
                      notes: null,
                      ingredients: [
                        {
                          name: "Duck Breast",
                          quantity: 10,
                          unit: "oz",
                          category: "protein",
                          inferredFromTitle: true,
                        },
                      ],
                    },
                  ],
                }),
              },
            },
          ],
        }),
      }) as unknown as typeof fetch;

      const openaiRes = await analyzeMultipleMealsWithAI({
        text: "Seared Duck Breast",
        targetServings: 2,
        keys: { preferredAiProvider: "openai", openaiApiKey: "sk-test-openai" },
      });
      expect(openaiRes?.analyzerLabel).toContain("ChatGPT");
      expect(openaiRes?.meals?.[0].extractionMethod).toBe("openai-text");
      expect(openaiRes?.meals?.[0].mealTitle).toBe("Seared Duck Breast");

      // 2. Mock Anthropic Claude /v1/models discovery + /v1/messages Tool-Use response
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            data: [{ id: "claude-sonnet-4-5" }],
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            content: [
              {
                type: "tool_use",
                name: "record_extracted_meals",
                input: {
                  meals: [
                    {
                      mealTitle: "Miso Glazed Salmon",
                      ingredients: [
                        {
                          name: "Atlantic Salmon",
                          quantity: 10,
                          unit: "oz",
                          category: "protein",
                        },
                      ],
                    },
                  ],
                },
              },
            ],
          }),
        }) as unknown as typeof fetch;

      const claudeRes = await analyzeMultipleMealsWithAI({
        images: [{ imageBase64: "dGVzdA==", imageMimeType: "image/jpeg" }],
        targetServings: 2,
        keys: { preferredAiProvider: "claude", anthropicApiKey: "sk-ant-test" },
      });
      expect(claudeRes?.analyzerLabel).toContain("Claude");
      expect(claudeRes?.meals?.[0].extractionMethod).toBe("claude-vision");
      expect(claudeRes?.meals?.[0].mealTitle).toBe("Miso Glazed Salmon");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("matches updated cut points (<2.0 good, 2.0-3.5 ok, >=3.5 bad) and 4-meal reference figures", () => {
    expect(verdictOf(1.99)).toBe("good");
    expect(verdictOf(2.0)).toBe("ok");
    expect(verdictOf(3.49)).toBe("ok");
    expect(verdictOf(3.5)).toBe("bad");

    const metrics = REFERENCE_FOUR_MEALS.map((meal) =>
      computeMealMetrics({
        meal,
        weeklyCost: 105.52,
        mealsPerWeek: 4,
        servings: 2,
        basis: "portion",
      })
    );

    expect(metrics[0].portionTotal).toBeCloseTo(15.65, 2);
    expect(metrics[0].packTotal).toBeCloseTo(21.04, 2);
    expect(metrics[0].ratio).toBeCloseTo(1.69, 2);
    expect(metrics[0].verdict).toBe("good");

    expect(metrics[1].portionTotal).toBeCloseTo(10.97, 2);
    expect(metrics[1].packTotal).toBeCloseTo(18.54, 2);
    expect(metrics[1].ratio).toBeCloseTo(2.4, 2);
    expect(metrics[1].verdict).toBe("ok");

    expect(metrics[2].portionTotal).toBeCloseTo(9.81, 2);
    expect(metrics[2].packTotal).toBeCloseTo(18.04, 2);
    expect(metrics[2].ratio).toBeCloseTo(2.69, 2);
    expect(metrics[2].verdict).toBe("ok");

    expect(metrics[3].portionTotal).toBeCloseTo(6.96, 2);
    expect(metrics[3].packTotal).toBeCloseTo(16.03, 2);
    expect(metrics[3].ratio).toBeCloseTo(3.79, 2);
    expect(metrics[3].verdict).toBe("bad");

    const sumPortion = metrics.reduce((s, m) => s + m.portionTotal, 0);
    expect(sumPortion).toBeCloseTo(43.39, 2);
    expect(105.52 / sumPortion).toBeCloseTo(2.43, 2);
  });
});
