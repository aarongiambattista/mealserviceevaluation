"use client";

import React from "react";
import {
  BookOpen,
  Camera,
  ClipboardPaste,
  FileImage,
  KeyRound,
  Loader2,
  Plus,
  Scale,
  Server,
  Sparkles,
  Trash2,
  UploadCloud,
  Utensils,
  X,
} from "lucide-react";
import {
  AboutModal,
  ApiKeysModal,
  InfrastructureModal,
  ServerStatus,
} from "@/components/Modals";
import { VerdictDashboard } from "@/components/VerdictDashboard";
import { detectCardRectsFromRgba, filterCleanOcrLines } from "@/lib/ocr-utils";
import { SAMPLE_PRESETS, SamplePreset } from "@/lib/presets";
import {
  ApiKeysOverride,
  DEFAULT_GEMINI_API_KEY,
  ExtractedIngredient,
  MealServiceName,
  MultiMealEvaluationResponse,
  StoreTier,
  ValueEvaluationResult,
} from "@/lib/types";

const MAX_SCREENSHOTS = 10;

const SERVICES: MealServiceName[] = [
  "HelloFresh",
  "Blue Apron",
  "Home Chef",
  "Dinnerly",
  "EveryPlate",
  "Factor",
  "Marley Spoon",
  "Sunbasket",
  "Gobble",
  "Hungryroot",
  "Other",
];

const STORE_OPTIONS: Array<{ value: StoreTier; label: string }> = [
  { value: "average", label: "US Grocery Avg + Live Receipts" },
  { value: "aldi", label: "ALDI (Budget Benchmark)" },
  { value: "walmart", label: "Walmart Supercenter" },
  { value: "kroger", label: "Kroger / Ralphs / Fred Meyer" },
  { value: "traderjoes", label: "Trader Joe's" },
  { value: "target", label: "Target (Good & Gather)" },
  { value: "wholefoods", label: "Whole Foods 365" },
];

const LOCAL_KEYS_STORAGE = "mealkitvalue_api_keys_v1";

interface UploadedScreenshot {
  id: string;
  fileName: string;
  dataUrl: string;
  mimeType: string;
  detectedCardCount: number;
}

async function prepareScreenshotFile(file: File): Promise<UploadedScreenshot> {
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
        const outUrl = canvas.toDataURL("image/jpeg", 0.92);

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

export default function HomePage() {
  const [inputMode, setInputMode] = React.useState<"text" | "screenshot">("text");
  const [mealText, setMealText] = React.useState<string>(SAMPLE_PRESETS[1].mealText);
  const [screenshots, setScreenshots] = React.useState<UploadedScreenshot[]>([]);

  const [service, setService] = React.useState<MealServiceName>("HelloFresh");
  const [weeklyCost, setWeeklyCost] = React.useState<string>("71.93");
  const [mealsPerWeek, setMealsPerWeek] = React.useState<number>(3);
  const [servingsPerMeal, setServingsPerMeal] = React.useState<number>(2);
  const [storeTier, setStoreTier] = React.useState<StoreTier>("average");
  const [zipCode, setZipCode] = React.useState<string>("");

  const [isAnalyzing, setIsAnalyzing] = React.useState<boolean>(false);
  const [statusStep, setStatusStep] = React.useState<string>("");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [aiWarningMsg, setAiWarningMsg] = React.useState<string | null>(null);
  const [evaluations, setEvaluations] = React.useState<ValueEvaluationResult[]>([]);
  const [activeTabIndex, setActiveTabIndex] = React.useState<number>(0);

  const [aboutOpen, setAboutOpen] = React.useState<boolean>(false);
  const [infraOpen, setInfraOpen] = React.useState<boolean>(false);
  const [keysOpen, setKeysOpen] = React.useState<boolean>(false);
  const [apiKeys, setApiKeys] = React.useState<ApiKeysOverride>({
    geminiApiKey: DEFAULT_GEMINI_API_KEY,
  });
  const [serverStatus, setServerStatus] = React.useState<ServerStatus | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    let loadedKeys: ApiKeysOverride = { geminiApiKey: DEFAULT_GEMINI_API_KEY };
    try {
      const saved = localStorage.getItem(LOCAL_KEYS_STORAGE);
      if (saved) {
        const parsed = JSON.parse(saved) as ApiKeysOverride;
        loadedKeys = {
          ...parsed,
          geminiApiKey: parsed.geminiClearedByUser
            ? parsed.geminiApiKey
            : parsed.geminiApiKey || DEFAULT_GEMINI_API_KEY,
        };
        setApiKeys(loadedKeys);
      }
    } catch {
      // Ignore
    }

    fetch("/api/status")
      .then((r) => r.json() as Promise<ServerStatus>)
      .then((s) => setServerStatus(s))
      .catch(() => {});

    void triggerAnalysis({
      overrideText: SAMPLE_PRESETS[1].mealText,
      overrideService: SAMPLE_PRESETS[1].service,
      overrideWeeklyCost: SAMPLE_PRESETS[1].weeklyCost,
      overrideMealsPerWeek: SAMPLE_PRESETS[1].mealsPerWeek,
      overrideServings: SAMPLE_PRESETS[1].servingsPerMeal,
      overrideKeys: { ...loadedKeys, preferredAiProvider: "local" },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilesSelected = React.useCallback(async (fileList: FileList | File[]) => {
    setErrorMsg(null);
    const incoming = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (incoming.length === 0) return;

    try {
      const prepared = await Promise.all(incoming.map((f) => prepareScreenshotFile(f)));
      setScreenshots((prev) => [...prev, ...prepared].slice(0, MAX_SCREENSHOTS));
      setInputMode("screenshot");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not process screenshot");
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
        await handleFilesSelected(imageFiles);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFilesSelected]);

  const handleSaveKeys = (updated: ApiKeysOverride) => {
    setApiKeys(updated);
    try {
      localStorage.setItem(LOCAL_KEYS_STORAGE, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const triggerAnalysis = async (opts?: {
    overrideText?: string;
    overrideService?: MealServiceName;
    overrideWeeklyCost?: number;
    overrideMealsPerWeek?: number;
    overrideServings?: number;
    overrideStore?: StoreTier;
    overrideKeys?: ApiKeysOverride;
  }) => {
    setErrorMsg(null);
    setAiWarningMsg(null);
    setIsAnalyzing(true);

    const activeKeys = opts?.overrideKeys ?? apiKeys;
    const activeService = opts?.overrideService ?? service;
    const activeWeeklyCost = opts?.overrideWeeklyCost ?? parseFloat(weeklyCost);
    const activeMealsPerWeek = opts?.overrideMealsPerWeek ?? mealsPerWeek;
    const activeServings = opts?.overrideServings ?? servingsPerMeal;
    const activeStore = opts?.overrideStore ?? storeTier;

    const useScreenshots =
      !opts?.overrideText && inputMode === "screenshot" && screenshots.length > 0;
    const textPayload =
      opts?.overrideText ?? (inputMode === "text" ? mealText.trim() : "");

    try {
      const pref = activeKeys.preferredAiProvider || "auto";
      const hasCloudVisionAi =
        pref !== "local" &&
        Boolean(
          activeKeys.geminiApiKey ||
            activeKeys.openaiApiKey ||
            activeKeys.anthropicApiKey ||
            (!activeKeys.geminiClearedByUser && serverStatus?.geminiServerConfigured) ||
            serverStatus?.openaiServerConfigured ||
            serverStatus?.anthropicServerConfigured
        );

      if (useScreenshots && hasCloudVisionAi) {
        setStatusStep(
          `Analyzing ${screenshots.length} screenshot${screenshots.length > 1 ? "s" : ""} with Vision AI...`
        );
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
            service: activeService,
            weeklyCost: activeWeeklyCost,
            mealsPerWeek: activeMealsPerWeek,
            servingsPerMeal: activeServings,
            storeTier: activeStore,
            zipCode: zipCode.trim() || undefined,
            keys: activeKeys,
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
          setEvaluations(evalList);
          setActiveTabIndex(0);
          if (multi.aiWarning) setAiWarningMsg(multi.aiWarning);
          return;
        }
        if (cloudData?.aiWarning) {
          setAiWarningMsg(
            `${cloudData.aiWarning} — Automatically used local multi-card OCR instead.`
          );
        }
      }

      let screenshotPayloads: Array<{ cardOcrBlocks: string[] }> = [];
      if (useScreenshots) {
        setStatusStep("Scanning meal cards with local OCR...");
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

      setStatusStep("Matching comparable grocery store prices...");

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealText: useScreenshots ? "" : textPayload,
          screenshots: useScreenshots ? screenshotPayloads : undefined,
          service: activeService,
          weeklyCost: activeWeeklyCost,
          mealsPerWeek: activeMealsPerWeek,
          servingsPerMeal: activeServings,
          storeTier: activeStore,
          zipCode: zipCode.trim() || undefined,
          keys: useScreenshots ? { ...activeKeys, preferredAiProvider: "local" } : activeKeys,
        }),
      });

      const data = (await res.json()) as MultiMealEvaluationResponse &
        Partial<ValueEvaluationResult> & { error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to evaluate meals");

      const multi = data as MultiMealEvaluationResponse;
      if (multi.aiWarning) setAiWarningMsg(multi.aiWarning);
      const evalList =
        Array.isArray(multi.evaluations) && multi.evaluations.length > 0
          ? multi.evaluations
          : [data as ValueEvaluationResult];

      setEvaluations(evalList);
      setActiveTabIndex(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to analyze meals");
    } finally {
      setIsAnalyzing(false);
      setStatusStep("");
    }
  };

  const handleLoadPreset = (preset: SamplePreset) => {
    setInputMode("text");
    setMealText(preset.mealText);
    setService(preset.service);
    setWeeklyCost(preset.weeklyCost.toFixed(2));
    setMealsPerWeek(preset.mealsPerWeek);
    setServingsPerMeal(preset.servingsPerMeal);
    void triggerAnalysis({
      overrideText: preset.mealText,
      overrideService: preset.service,
      overrideWeeklyCost: preset.weeklyCost,
      overrideMealsPerWeek: preset.mealsPerWeek,
      overrideServings: preset.servingsPerMeal,
    });
  };

  const handleRepriceMeals = async (opts: {
    targetTabIndex?: number;
    updatedIngredients?: ExtractedIngredient[];
    nextStore?: StoreTier;
  }) => {
    if (evaluations.length === 0) return;
    setIsAnalyzing(true);
    setStatusStep("Updating grocery prices...");
    setErrorMsg(null);

    try {
      const updatedEvals = await Promise.all(
        evaluations.map(async (ev, idx) => {
          if (typeof opts.targetTabIndex === "number" && opts.targetTabIndex !== idx) {
            return ev;
          }
          const nextMeal =
            typeof opts.targetTabIndex === "number" && opts.updatedIngredients
              ? { ...ev.meal, ingredients: opts.updatedIngredients }
              : ev.meal;

          const res = await fetch("/api/reprice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              meal: nextMeal,
              service,
              weeklyCost: parseFloat(weeklyCost) || ev.plan.weeklyCost,
              mealsPerWeek,
              servingsPerMeal,
              storeTier: opts.nextStore ?? storeTier,
              zipCode: zipCode.trim() || undefined,
              analyzerLabel: ev.infrastructureUsed.analyzer,
              keys: apiKeys,
            }),
          });
          const data = (await res.json()) as ValueEvaluationResult & { error?: string };
          if (!res.ok) throw new Error(data.error || "Repricing failed");
          return data as ValueEvaluationResult;
        })
      );
      setEvaluations(updatedEvals);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not recalculate prices");
    } finally {
      setIsAnalyzing(false);
      setStatusStep("");
    }
  };

  const parsedCost = parseFloat(weeklyCost) || 0;
  const previewPerMeal = mealsPerWeek > 0 ? parsedCost / mealsPerWeek : 0;
  const previewPerServing = servingsPerMeal > 0 ? previewPerMeal / servingsPerMeal : 0;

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

  const hasAnyKeys = Boolean(
    activeAiLabel || apiKeys.krogerClientId || serverStatus?.krogerServerConfigured
  );

  const safeTabIndex = Math.min(activeTabIndex, Math.max(0, evaluations.length - 1));
  const activeResult = evaluations[safeTabIndex] || null;
  const totalPreviewCards = screenshots.reduce((sum, s) => sum + s.detectedCardCount, 0);

  return (
    <div className="min-h-screen w-full pb-16">
      <header className="sticky top-0 z-30 w-full border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="flex w-full flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:px-8 2xl:px-10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-zinc-900">
                  Meal Kit Value
                </span>
                <span className="hidden rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline-block">
                  Meal Delivery vs. Grocery Evaluator
                </span>
              </div>
              <p className="text-xs text-zinc-500">
                Compare HelloFresh, Blue Apron, Home Chef &amp; Dinnerly against real store prices
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
              About
            </button>
            <button
              type="button"
              onClick={() => setInfraOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
            >
              <Server className="h-3.5 w-3.5 text-emerald-700" />
              Infrastructure
            </button>
            <button
              type="button"
              onClick={() => setKeysOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              <KeyRound className="h-3.5 w-3.5 text-amber-600" />
              API Keys
              {hasAnyKeys && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mt-4 w-full px-3 sm:mt-6 sm:px-6 lg:px-8 2xl:px-10">
        <div className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200/90 bg-white px-3.5 py-3 shadow-2xs sm:px-5">
          <span className="mr-1 flex items-center gap-1.5 text-xs font-semibold text-zinc-500">
            <Utensils className="h-3.5 w-3.5 text-emerald-600" />
            Try a real meal plan example:
          </span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50/80 px-2.5 py-1.5 text-xs font-medium text-zinc-800 transition hover:border-emerald-400 hover:bg-emerald-50/60"
            >
              <span>{preset.badge}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[10px] font-bold ${
                  preset.expectedTier === "Good Value"
                    ? "bg-emerald-100 text-emerald-800"
                    : preset.expectedTier === "OK Value"
                    ? "bg-amber-100 text-amber-900"
                    : preset.expectedTier === "Bad Value"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-indigo-100 text-indigo-800"
                }`}
              >
                {preset.expectedTier}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 xl:gap-7">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void triggerAnalysis();
            }}
            className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs sm:p-5 lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4"
          >
            <div>
              <h1 className="text-lg font-bold text-zinc-900">1. Input Your Meal(s)</h1>
              <p className="text-xs text-zinc-500">
                Upload/paste up to {MAX_SCREENSHOTS} screenshots (Ctrl+V anywhere) or copy/paste text.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-100 p-1">
              <button
                type="button"
                onClick={() => setInputMode("text")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  inputMode === "text"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                Copy / Paste Text
              </button>
              <button
                type="button"
                onClick={() => setInputMode("screenshot")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  inputMode === "screenshot"
                    ? "bg-white text-zinc-900 shadow-xs"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <Camera className="h-3.5 w-3.5" />
                Screenshots ({screenshots.length}/{MAX_SCREENSHOTS})
              </button>
            </div>

            {inputMode === "text" ? (
              <textarea
                rows={8}
                value={mealText}
                onChange={(e) => setMealText(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50/40 p-3.5 text-sm leading-relaxed text-zinc-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
              />
            ) : (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleFilesSelected(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />
                {screenshots.length === 0 ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (e.dataTransfer.files?.length) void handleFilesSelected(e.dataTransfer.files);
                    }}
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/70 px-4 py-10 text-center transition hover:border-emerald-500"
                  >
                    <UploadCloud className="h-9 w-9 text-emerald-600" />
                    <p className="mt-2.5 text-sm font-semibold text-zinc-800">
                      Click to select, drag &amp; drop, or press Ctrl+V
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-zinc-700">
                        {screenshots.length}/{MAX_SCREENSHOTS} ready (~{totalPreviewCards} cards)
                      </span>
                      <button
                        type="button"
                        onClick={() => setScreenshots([])}
                        className="inline-flex items-center gap-1 font-medium text-rose-600 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" /> Clear all
                      </button>
                    </div>
                    <div className="grid max-h-72 grid-cols-2 gap-2.5 overflow-y-auto pr-1 2xl:grid-cols-3">
                      {screenshots.map((shot, idx) => (
                        <div key={shot.id} className="relative rounded-xl border border-zinc-200 bg-zinc-50 p-1.5">
                          <img src={shot.dataUrl} alt={shot.fileName} className="h-24 w-full rounded-lg bg-white object-contain" />
                          <span className="absolute top-2.5 left-2.5 rounded-md bg-zinc-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            #{idx + 1} • {shot.detectedCardCount}c
                          </span>
                          <button
                            type="button"
                            onClick={() => setScreenshots((prev) => prev.filter((s) => s.id !== shot.id))}
                            className="absolute top-2.5 right-2.5 rounded-md bg-white/95 p-1 text-zinc-600 shadow-xs"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                          <div className="mt-1 flex items-center gap-1 truncate px-1 text-[11px] text-zinc-500">
                            <FileImage className="h-3 w-3 shrink-0 text-emerald-600" />
                            <span className="truncate">{shot.fileName}</span>
                          </div>
                        </div>
                      ))}
                      {screenshots.length < MAX_SCREENSHOTS && (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex min-h-[118px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/50 p-2 text-xs font-semibold text-zinc-600"
                        >
                          <Plus className="h-5 w-5 text-emerald-600" />
                          <span>Add Screenshot</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="border-t border-zinc-100 pt-4">
              <h2 className="text-base font-bold text-zinc-900">2. Your Meal Plan Cost &amp; Servings</h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Meal Delivery Service</label>
                  <select
                    value={service}
                    onChange={(e) => setService(e.target.value as MealServiceName)}
                    className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-900"
                  >
                    {SERVICES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Weekly Plan Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={weeklyCost}
                    onChange={(e) => setWeeklyCost(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-semibold text-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Meals per Week</label>
                  <div className="mt-1 grid grid-cols-6 gap-1">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setMealsPerWeek(n)}
                        className={`rounded-lg border py-1.5 text-xs font-semibold ${
                          mealsPerWeek === n ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-200 bg-zinc-50 text-zinc-700"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">Servings per Meal</label>
                  <div className="mt-1 grid grid-cols-4 gap-1">
                    {[1, 2, 4, 6].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setServingsPerMeal(s)}
                        className={`rounded-lg border py-1.5 text-xs font-semibold ${
                          servingsPerMeal === s ? "border-emerald-600 bg-emerald-600 text-white" : "border-zinc-200 bg-zinc-50 text-zinc-700"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-zinc-100/80 px-3.5 py-2 text-xs text-zinc-600">
                <span>Your plan cost per meal:</span>
                <span className="font-bold text-zinc-900">
                  ${previewPerMeal.toFixed(2)} / meal (${previewPerServing.toFixed(2)} / serving)
                </span>
              </div>
            </div>

            <div className="border-t border-zinc-100 pt-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700">Grocery Store Benchmark</label>
                  <select
                    value={storeTier}
                    onChange={(e) => {
                      const next = e.target.value as StoreTier;
                      setStoreTier(next);
                      if (evaluations.length > 0) void handleRepriceMeals({ nextStore: next });
                    }}
                    className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900"
                  >
                    {STORE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700">ZIP Code</label>
                  <input
                    type="text"
                    maxLength={5}
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="70125"
                    className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-900"
                  />
                </div>
              </div>
            </div>

            {aiWarningMsg && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                {aiWarningMsg}
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isAnalyzing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {statusStep || "Analyzing Meals & Grocery Prices..."}
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Evaluate Meal Value
                </>
              )}
            </button>
          </form>

          <div className="min-w-0 lg:col-span-7 xl:col-span-8">
            {activeResult ? (
              <VerdictDashboard
                result={activeResult}
                allEvaluations={evaluations}
                activeTabIndex={safeTabIndex}
                onSelectTab={(idx) => setActiveTabIndex(idx)}
                isRepricing={isAnalyzing}
                onUpdateIngredients={(updated) =>
                  void handleRepriceMeals({
                    targetTabIndex: safeTabIndex,
                    updatedIngredients: updated,
                  })
                }
              />
            ) : (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                <p className="mt-3 text-sm font-semibold text-zinc-800">
                  Calculating grocery store ingredient comparison...
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <InfrastructureModal
        open={infraOpen}
        onClose={() => setInfraOpen(false)}
        status={serverStatus}
        activeAiLabel={activeAiLabel}
        hasClientKroger={Boolean(apiKeys.krogerClientId && apiKeys.krogerClientSecret)}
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
