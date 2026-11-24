"use client";

import React from "react";
import { AboutPanel } from "@/components/AboutPanel";
import { ExampleChips } from "@/components/ExampleChips";
import { Header } from "@/components/Header";
import { IngredientTable } from "@/components/IngredientTable";
import { InputPanel, ScreenshotItem } from "@/components/InputPanel";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import {
  ApiKeysModal,
  InfrastructureModal,
  ServerStatus,
} from "@/components/Modals";
import { VerdictCard } from "@/components/VerdictCard";
import { matchCatalogItem } from "@/lib/grocery-catalog";
import { detectCardRectsFromRgba, filterCleanOcrLines } from "@/lib/ocr-utils";
import {
  EXAMPLE_CHIPS,
  ExamplePreset,
  REFERENCE_FOUR_MEALS,
} from "@/lib/sample-data";
import {
  ApiKeysOverride,
  DEFAULT_GEMINI_API_KEY,
  ExtractedIngredient,
  MealServiceName,
  MultiMealEvaluationResponse,
  StoreTier,
  ValueEvaluationResult,
} from "@/lib/types";
import {
  CostBasis,
  IngredientRow,
  Meal,
  computeMealMetrics,
  mapEvaluationToMeal,
} from "@/lib/value";

const MAX_SCREENSHOTS = 10;
const LOCAL_KEYS_STORAGE = "mealkitvalue_api_keys_v1";

async function prepareScreenshotFile(file: File): Promise<ScreenshotItem> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format"));
      img.onload = () => {
        const maxDim = 2400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            fileName: file.name || "screenshot.jpg",
            dataUrl: reader.result as string,
            mimeType: file.type || "image/png",
            detectedCardCount: 1,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const imgData = ctx.getImageData(0, 0, width, height);
        const cardRects = detectCardRectsFromRgba(imgData.data, width, height);
        const outUrl = canvas.toDataURL("image/jpeg", 0.9);

        resolve({
          id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fileName: file.name || "pasted-screenshot.jpg",
          dataUrl: outUrl,
          mimeType: "image/jpeg",
          detectedCardCount: cardRects.length,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

async function extractCleanCardBlocksFromDataUrl(
  dataUrl: string,
  worker: any
): Promise<string[]> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Failed to decode screenshot"));
    el.src = dataUrl;
  });

  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = img.width;
  baseCanvas.height = img.height;
  const baseCtx = baseCanvas.getContext("2d");
  if (!baseCtx) return [];

  baseCtx.drawImage(img, 0, 0);
  const rgba = baseCtx.getImageData(0, 0, img.width, img.height).data;
  const rects = detectCardRectsFromRgba(rgba, img.width, img.height);

  const cardBlocks: string[] = [];
  for (const rect of rects) {
    const scale = Math.max(1, 780 / Math.max(1, rect.width));
    const cropCanvas = document.createElement("canvas");
    cropCanvas.width = Math.round(rect.width * scale);
    cropCanvas.height = Math.round(rect.height * scale);
    const cropCtx = cropCanvas.getContext("2d");
    if (!cropCtx) continue;

    cropCtx.imageSmoothingEnabled = true;
    cropCtx.imageSmoothingQuality = "high";
    cropCtx.drawImage(
      baseCanvas,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      0,
      0,
      cropCanvas.width,
      cropCanvas.height
    );

    const cropUrl = cropCanvas.toDataURL("image/jpeg", 0.92);
    const ocrRes = await worker.recognize(cropUrl, {}, { blocks: true });

    const candidateLines: Array<{ text: string; confidence: number }> = [];
    for (const blk of ocrRes?.data?.blocks || []) {
      for (const par of blk.paragraphs || []) {
        for (const ln of par.lines || []) {
          candidateLines.push({ text: ln.text, confidence: ln.confidence });
        }
      }
    }

    const cleanedLines = filterCleanOcrLines(candidateLines);
    if (cleanedLines.length > 0) {
      cardBlocks.push(cleanedLines.join("\n"));
    }
  }

  return cardBlocks;
}

function parseRowQuantityString(qStr: string): { quantity: number; unit: string } {
  const m = qStr.trim().match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
  if (!m) return { quantity: 1, unit: "unit" };
  return {
    quantity: parseFloat(m[1]) || 1,
    unit: m[2]?.trim() || "unit",
  };
}

export default function HomePage() {
  // Header panels / modals
  const [aboutOpen, setAboutOpen] = React.useState(false);
  const [infraOpen, setInfraOpen] = React.useState(false);
  const [keysOpen, setKeysOpen] = React.useState(false);
  const [apiKeys, setApiKeys] = React.useState<ApiKeysOverride>({
    geminiApiKey: DEFAULT_GEMINI_API_KEY,
  });
  const [serverStatus, setServerStatus] = React.useState<ServerStatus | null>(null);

  // Form inputs (initialized with the Build Spec Section 7 4-meal reference set)
  const [activeExampleId, setActiveExampleId] = React.useState<string | null>(
    "reference-4meal-box"
  );
  const [inputMode, setInputMode] = React.useState<"text" | "screenshots">("text");
  const [mealText, setMealText] = React.useState<string>(
    EXAMPLE_CHIPS[3].mealText
  );
  const [screenshots, setScreenshots] = React.useState<ScreenshotItem[]>([]);

  const [service, setService] = React.useState<MealServiceName>("HelloFresh");
  const [weeklyCostInput, setWeeklyCostInput] = React.useState<string>("105.52");
  const [mealsPerWeek, setMealsPerWeek] = React.useState<number>(4);
  const [servings, setServings] = React.useState<number>(2);
  const [benchmark, setBenchmark] = React.useState<StoreTier>("average");
  const [zipCode, setZipCode] = React.useState<string>("70125");

  // Results state
  const [meals, setMeals] = React.useState<Meal[]>(REFERENCE_FOUR_MEALS);
  const [activeTabIndex, setActiveTabIndex] = React.useState<number>(0);
  const [basis, setBasis] = React.useState<CostBasis>("portion");
  const [isEvaluating, setIsEvaluating] = React.useState<boolean>(false);
  const [isRepricing, setIsRepricing] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [warningMsg, setWarningMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_KEYS_STORAGE);
      if (saved) {
        const parsed = JSON.parse(saved) as ApiKeysOverride;
        setApiKeys({
          ...parsed,
          geminiApiKey: parsed.geminiClearedByUser
            ? parsed.geminiApiKey
            : parsed.geminiApiKey || DEFAULT_GEMINI_API_KEY,
        });
      }
    } catch {
      // Ignore storage error
    }

    fetch("/api/status")
      .then((r) => r.json() as Promise<ServerStatus>)
      .then((s) => setServerStatus(s))
      .catch(() => {});
  }, []);

  const handleAddFiles = React.useCallback(async (fileList: FileList | File[]) => {
    setErrorMsg(null);
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) return;

    try {
      const prepared = await Promise.all(incoming.map((f) => prepareScreenshotFile(f)));
      setScreenshots((prev) => {
        const merged = [...prev, ...prepared].slice(0, MAX_SCREENSHOTS);
        return merged;
      });
      setInputMode("screenshots");
      setActiveExampleId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not read screenshot.");
    }
  }, []);

  React.useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const imageFiles: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        await handleAddFiles(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleAddFiles]);

  const handleSaveKeys = (updated: ApiKeysOverride) => {
    setApiKeys(updated);
    try {
      localStorage.setItem(LOCAL_KEYS_STORAGE, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const handleSelectExample = (preset: ExamplePreset) => {
    setActiveExampleId(preset.id);
    setErrorMsg(null);
    setWarningMsg(null);
    setInputMode("text");
    setMealText(preset.mealText);
    setService(preset.service);
    setWeeklyCostInput(preset.weeklyCost.toFixed(2));
    setMealsPerWeek(preset.mealsPerWeek);
    setServings(preset.servings);
    setBenchmark(preset.benchmark);
    setZipCode(preset.zipCode);
    setMeals(preset.meals);
    setActiveTabIndex(0);
  };

  const handleClearMeals = () => {
    setActiveExampleId(null);
    setMeals([]);
    setMealText("");
    setScreenshots([]);
    setErrorMsg(null);
    setWarningMsg(null);
    setActiveTabIndex(0);
  };

  const handleEvaluate = async () => {
    setErrorMsg(null);
    setWarningMsg(null);

    const parsedWeekly = parseFloat(weeklyCostInput);
    if (!Number.isFinite(parsedWeekly) || parsedWeekly <= 0) {
      setErrorMsg("Enter a weekly plan cost greater than $0.");
      return;
    }

    const useScreenshots = inputMode === "screenshots" && screenshots.length > 0;
    if (!useScreenshots && !mealText.trim()) {
      setErrorMsg(
        inputMode === "screenshots"
          ? "Add at least one meal screenshot or switch to Paste text."
          : "Paste meal text or switch to Screenshots to evaluate."
      );
      return;
    }

    setIsEvaluating(true);
    setActiveExampleId(null);

    try {
      const pref = apiKeys.preferredAiProvider || "auto";
      const hasCloudVisionAi =
        pref !== "local" &&
        Boolean(
          apiKeys.geminiApiKey ||
            apiKeys.openaiApiKey ||
            apiKeys.anthropicApiKey ||
            (!apiKeys.geminiClearedByUser && serverStatus?.geminiServerConfigured) ||
            serverStatus?.openaiServerConfigured ||
            serverStatus?.anthropicServerConfigured
        );

      if (useScreenshots && hasCloudVisionAi) {
        const cloudPayloads = screenshots.map((s) => ({
          imageBase64: s.dataUrl,
          imageMimeType: s.mimeType,
        }));

        const cloudRes = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mealText: "",
            screenshots: cloudPayloads,
            requireCloudAiOnly: true,
            service,
            weeklyCost: parsedWeekly,
            mealsPerWeek,
            servingsPerMeal: servings,
            storeTier: benchmark,
            zipCode: zipCode.trim() || undefined,
            keys: apiKeys,
          }),
        });

        const cloudData = (await cloudRes.json()) as MultiMealEvaluationResponse &
          Partial<ValueEvaluationResult> & {
            aiFallbackRequired?: boolean;
            aiWarning?: string;
            error?: string;
          };
        if (cloudRes.ok && !cloudData.aiFallbackRequired) {
          const multi = cloudData as MultiMealEvaluationResponse;
          const evalList =
            Array.isArray(multi.evaluations) && multi.evaluations.length > 0
              ? multi.evaluations
              : [cloudData as ValueEvaluationResult];

          setMeals(evalList.map(mapEvaluationToMeal));
          setActiveTabIndex(0);
          if (multi.aiWarning) setWarningMsg(multi.aiWarning);

          const detectedServ = evalList[0]?.meal.detectedServings;
          if (detectedServ && detectedServ !== servings) {
            setServings(detectedServ);
          }
          return;
        }

        if (cloudData?.aiWarning) {
          setWarningMsg(
            `${cloudData.aiWarning} — Used local multi-card OCR fallback.`
          );
        }
      }

      let screenshotPayloads: Array<{ cardOcrBlocks: string[] }> = [];
      if (useScreenshots) {
        const { createWorker } = await import("tesseract.js");
        const worker = await createWorker("eng");
        try {
          for (const shot of screenshots) {
            const blocks = await extractCleanCardBlocksFromDataUrl(
              shot.dataUrl,
              worker
            );
            screenshotPayloads.push({ cardOcrBlocks: blocks });
          }
        } finally {
          await worker.terminate();
        }
      }

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealText: useScreenshots ? "" : mealText.trim(),
          screenshots: useScreenshots ? screenshotPayloads : undefined,
          service,
          weeklyCost: parsedWeekly,
          mealsPerWeek,
          servingsPerMeal: servings,
          storeTier: benchmark,
          zipCode: zipCode.trim() || undefined,
          keys: useScreenshots
            ? { ...apiKeys, preferredAiProvider: "local" }
            : apiKeys,
        }),
      });

      const data = (await res.json()) as MultiMealEvaluationResponse &
        Partial<ValueEvaluationResult> & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Could not evaluate meal value.");
      }

      const multi = data as MultiMealEvaluationResponse;
      if (multi.aiWarning) setWarningMsg(multi.aiWarning);
      const evalList =
        Array.isArray(multi.evaluations) && multi.evaluations.length > 0
          ? multi.evaluations
          : [data as ValueEvaluationResult];

      setMeals(evalList.map(mapEvaluationToMeal));
      setActiveTabIndex(0);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to evaluate meals."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const repriceCurrentMeals = async (
    targetMeals: Meal[],
    nextBenchmark: StoreTier
  ) => {
    if (targetMeals.length === 0) return;
    setIsRepricing(true);
    setErrorMsg(null);

    try {
      const numericWeekly = parseFloat(weeklyCostInput) || 105.52;
      const repriced = await Promise.all(
        targetMeals.map(async (m, idx) => {
          const ingredients: ExtractedIngredient[] = m.rows.map((r, rIdx) => {
            const parsedQ = parseRowQuantityString(r.quantity);
            return {
              id: r.id || `row-${idx}-${rIdx}`,
              rawText: `${r.quantity} ${r.name}`,
              name: r.name,
              quantity: parsedQ.quantity,
              unit: parsedQ.unit,
              category: matchCatalogItem(r.name).category,
            };
          });

          const res = await fetch("/api/reprice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              meal: {
                mealTitle: m.title,
                subtitle: m.subtitle || undefined,
                extractionMethod: "culinary-nlp",
                confidence: "high",
                ingredients,
              },
              service,
              weeklyCost: numericWeekly,
              mealsPerWeek,
              servingsPerMeal: servings,
              storeTier: nextBenchmark,
              zipCode: zipCode.trim() || undefined,
              keys: apiKeys,
            }),
          });
          const data = (await res.json()) as ValueEvaluationResult & { error?: string };
          if (!res.ok) throw new Error(data.error || "Repricing failed");
          return mapEvaluationToMeal(data as ValueEvaluationResult, idx);
        })
      );
      setMeals(repriced);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update store prices."
      );
    } finally {
      setIsRepricing(false);
    }
  };

  const handleSaveRowsForActiveMeal = (updatedRows: IngredientRow[]) => {
    const safeIdx = Math.min(activeTabIndex, Math.max(0, meals.length - 1));
    const nextMeals = meals.map((m, i) =>
      i === safeIdx ? { ...m, rows: updatedRows } : m
    );
    setMeals(nextMeals);
    void repriceCurrentMeals(nextMeals, benchmark);
  };

  const numericWeeklyCost = Math.max(0, parseFloat(weeklyCostInput) || 0);
  const safeTabIndex = Math.min(activeTabIndex, Math.max(0, meals.length - 1));
  const activeMeal = meals[safeTabIndex] || null;

  const activeMealMetrics = React.useMemo(() => {
    if (!activeMeal) return null;
    return computeMealMetrics({
      meal: activeMeal,
      weeklyCost: numericWeeklyCost,
      mealsPerWeek,
      servings,
      basis,
    });
  }, [activeMeal, numericWeeklyCost, mealsPerWeek, servings, basis]);

  const activeAiLabel =
    apiKeys.preferredAiProvider === "local"
      ? null
      : apiKeys.openaiApiKey || serverStatus?.openaiServerConfigured
      ? "ChatGPT Vision Connected"
      : apiKeys.anthropicApiKey || serverStatus?.anthropicServerConfigured
      ? "Claude Vision Connected"
      : apiKeys.geminiApiKey ||
        (!apiKeys.geminiClearedByUser && serverStatus?.geminiServerConfigured)
      ? "Gemini Vision Connected"
      : null;

  const hasConfiguredKeys = Boolean(
    activeAiLabel ||
      apiKeys.krogerClientId ||
      serverStatus?.krogerServerConfigured
  );

  return (
    <div className="min-h-screen bg-[var(--background)] pb-16 text-[var(--foreground)]">
      <Header
        aboutOpen={aboutOpen}
        onToggleAbout={() => setAboutOpen((o) => !o)}
        onOpenInfra={() => setInfraOpen(true)}
        onOpenApiKeys={() => setKeysOpen(true)}
        hasConfiguredKeys={hasConfiguredKeys}
      />

      <main className="w-full px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8 2xl:px-10">
        {/* Intro */}
        <div className="mb-6">
          <h1 className="text-[30px] leading-tight font-bold tracking-tight text-[var(--foreground)]">
            Is your meal kit worth the price?
          </h1>
          <p className="mt-1.5 text-[16px] text-[var(--muted-foreground)]">
            Compare HelloFresh, Blue Apron, Home Chef, and Dinnerly meals against real grocery store ingredient costs.
          </p>
        </div>

        {/* Collapsible About Panel */}
        <AboutPanel open={aboutOpen} onClose={() => setAboutOpen(false)} />

        {/* Examples Row */}
        <ExampleChips
          examples={EXAMPLE_CHIPS}
          activeId={activeExampleId}
          onSelect={handleSelectExample}
          onClear={handleClearMeals}
          hasMeals={meals.length > 0}
        />

        {/* Two-column row (stacks below ~900px) */}
        <div className="flex flex-wrap items-start gap-6">
          <InputPanel
            inputMode={inputMode}
            onChangeInputMode={setInputMode}
            mealText={mealText}
            onChangeMealText={(v) => {
              setMealText(v);
              setActiveExampleId(null);
            }}
            screenshots={screenshots}
            onAddFiles={handleAddFiles}
            onRemoveScreenshot={(id) =>
              setScreenshots((prev) => prev.filter((s) => s.id !== id))
            }
            service={service}
            onChangeService={setService}
            weeklyCostInput={weeklyCostInput}
            onChangeWeeklyCostInput={setWeeklyCostInput}
            mealsPerWeek={mealsPerWeek}
            onChangeMealsPerWeek={setMealsPerWeek}
            servings={servings}
            onChangeServings={setServings}
            benchmark={benchmark}
            onChangeBenchmark={(next) => {
              setBenchmark(next);
              if (meals.length > 0 && activeExampleId === null) {
                void repriceCurrentMeals(meals, next);
              }
            }}
            zipCode={zipCode}
            onChangeZipCode={setZipCode}
            isEvaluating={isEvaluating}
            errorMessage={errorMsg}
            warningMessage={warningMsg}
            onEvaluate={() => void handleEvaluate()}
          />

          {/* Right Results Column (hidden when Empty & not loading per Section 8) */}
          {(isEvaluating || (activeMeal && activeMealMetrics)) && (
            <div className="w-full min-w-0 min-[900px]:flex-[999_1_560px]">
              {warningMsg && (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] px-4 py-3 text-[14px] text-[var(--ok-fg)]"
                >
                  {warningMsg}
                </div>
              )}
              {isEvaluating ? (
                <LoadingSkeleton />
              ) : (
                activeMeal &&
                activeMealMetrics && (
                  <>
                    <VerdictCard
                      meals={meals}
                      activeIndex={safeTabIndex}
                      onSelectIndex={setActiveTabIndex}
                      service={service}
                      weeklyCost={numericWeeklyCost}
                      mealsPerWeek={mealsPerWeek}
                      servings={servings}
                      basis={basis}
                      onChangeBasis={setBasis}
                    />
                    <IngredientTable
                      meal={activeMeal}
                      servings={servings}
                      basis={basis}
                      verdict={activeMealMetrics.verdict}
                      isRepricing={isRepricing}
                      onSaveRows={handleSaveRowsForActiveMeal}
                    />
                  </>
                )
              )}
            </div>
          )}
        </div>
      </main>

      <InfrastructureModal
        open={infraOpen}
        onClose={() => setInfraOpen(false)}
        status={serverStatus}
        activeAiLabel={activeAiLabel}
        hasClientKroger={Boolean(
          apiKeys.krogerClientId && apiKeys.krogerClientSecret
        )}
      />

      <ApiKeysModal
        open={keysOpen}
        onClose={() => setKeysOpen(false)}
        keys={apiKeys}
        onSave={handleSaveKeys}
      />
    </div>
  );
}
