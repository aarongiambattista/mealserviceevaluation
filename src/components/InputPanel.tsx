"use client";

import React from "react";
import { Upload, X } from "lucide-react";
import { MealServiceName, StoreTier } from "@/lib/types";
import { formatUsd } from "@/lib/value";

export interface ScreenshotItem {
  id: string;
  fileName: string;
  dataUrl: string;
  mimeType: string;
  detectedCardCount: number;
}

const SERVICES: MealServiceName[] = [
  "HelloFresh",
  "Blue Apron",
  "Home Chef",
  "Dinnerly",
  "EveryPlate",
  "Factor",
  "Marley Spoon",
  "Sunbasket",
];

const BENCHMARKS: Array<{ value: StoreTier; label: string }> = [
  { value: "average", label: "US grocery avg + live receipts" },
  { value: "kroger", label: "Kroger live pricing" },
  { value: "walmart", label: "Walmart" },
  { value: "aldi", label: "ALDI" },
  { value: "traderjoes", label: "Trader Joe's" },
  { value: "target", label: "Target" },
  { value: "wholefoods", label: "Whole Foods" },
];

export function InputPanel({
  inputMode,
  onChangeInputMode,
  mealText,
  onChangeMealText,
  screenshots,
  onAddFiles,
  onRemoveScreenshot,
  service,
  onChangeService,
  weeklyCostInput,
  onChangeWeeklyCostInput,
  mealsPerWeek,
  onChangeMealsPerWeek,
  servings,
  onChangeServings,
  benchmark,
  onChangeBenchmark,
  zipCode,
  onChangeZipCode,
  isEvaluating,
  errorMessage,
  warningMessage,
  onEvaluate,
}: {
  inputMode: "text" | "screenshots";
  onChangeInputMode: (mode: "text" | "screenshots") => void;
  mealText: string;
  onChangeMealText: (val: string) => void;
  screenshots: ScreenshotItem[];
  onAddFiles: (files: FileList | File[]) => void;
  onRemoveScreenshot: (id: string) => void;
  service: MealServiceName;
  onChangeService: (s: MealServiceName) => void;
  weeklyCostInput: string;
  onChangeWeeklyCostInput: (val: string) => void;
  mealsPerWeek: number;
  onChangeMealsPerWeek: (n: number) => void;
  servings: number;
  onChangeServings: (n: number) => void;
  benchmark: StoreTier;
  onChangeBenchmark: (b: StoreTier) => void;
  zipCode: string;
  onChangeZipCode: (z: string) => void;
  isEvaluating: boolean;
  errorMessage: string | null;
  warningMessage: string | null;
  onEvaluate: () => void;
}) {
  const fileRef = React.useRef<HTMLInputElement | null>(null);
  const maxScreenshots = 10;
  const remaining = Math.max(0, maxScreenshots - screenshots.length);
  const atLimit = screenshots.length >= maxScreenshots;

  const numericWeeklyCost = Math.max(0, parseFloat(weeklyCostInput) || 0);
  const perMeal = mealsPerWeek > 0 ? numericWeeklyCost / mealsPerWeek : 0;
  const perServing = servings > 0 ? perMeal / servings : 0;

  return (
    <div className="w-full min-[900px]:w-[380px] min-[900px]:shrink-0 lg:w-[420px] xl:w-[460px] 2xl:w-[500px]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onEvaluate();
        }}
        className="space-y-6 rounded-xl border border-[var(--border)] bg-[var(--background)] p-5"
      >
        {/* STEP 1 */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[12px] font-semibold text-[var(--primary-foreground)]">
              1
            </span>
            <h2 className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
              Add your meals
            </h2>
          </div>

          {/* ToggleGroup: Paste text | Screenshots */}
          <div
            role="group"
            aria-label="Meal input mode"
            className="grid grid-cols-2 gap-1 rounded-[10px] bg-[var(--muted)] p-1"
          >
            <button
              type="button"
              aria-pressed={inputMode === "text"}
              onClick={() => onChangeInputMode("text")}
              className={`min-h-11 rounded-[8px] px-3 text-[14px] font-medium transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                inputMode === "text"
                  ? "bg-[var(--background)] text-[var(--foreground)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Paste text
            </button>
            <button
              type="button"
              aria-pressed={inputMode === "screenshots"}
              onClick={() => onChangeInputMode("screenshots")}
              className={`min-h-11 rounded-[8px] px-2.5 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                inputMode === "screenshots"
                  ? "bg-[var(--background)] text-[var(--foreground)]"
                  : "text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              }`}
            >
              Screenshots · {screenshots.length}/{maxScreenshots}
            </button>
          </div>

          {inputMode === "text" ? (
            <div className="space-y-1.5">
              <label
                htmlFor="meal-text-input"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Meal text
              </label>
              <textarea
                id="meal-text-input"
                rows={8}
                value={mealText}
                onChange={(e) => onChangeMealText(e.target.value)}
                placeholder="Paste meal titles, descriptions, or recipe ingredient lists (separate multiple meals with ---)"
                className="w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] p-3 text-[14px] leading-relaxed text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <input
                ref={fileRef}
                id="screenshot-upload-input"
                type="file"
                accept="image/*"
                multiple
                disabled={atLimit}
                className="sr-only"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onAddFiles(e.target.files);
                    e.target.value = "";
                  }
                }}
              />

              {screenshots.length > 0 && (
                <div className="grid grid-cols-2 gap-2.5">
                  {screenshots.map((shot) => (
                    <div
                      key={shot.id}
                      className="relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2"
                    >
                      <img
                        src={shot.dataUrl}
                        alt={shot.fileName}
                        className="h-20 w-full rounded-[8px] bg-[var(--background)] object-contain"
                      />
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <span className="truncate text-[12px] text-[var(--muted-foreground)]">
                          {shot.fileName}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove screenshot ${shot.fileName}`}
                          onClick={() => onRemoveScreenshot(shot.id)}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                disabled={atLimit}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (!atLimit && e.dataTransfer.files?.length) {
                    onAddFiles(e.dataTransfer.files);
                  }
                }}
                className={`flex min-h-[104px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center transition-colors focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none ${
                  atLimit
                    ? "cursor-not-allowed border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                }`}
              >
                <Upload
                  className="h-4 w-4 text-[var(--muted-foreground)]"
                  aria-hidden="true"
                />
                <span className="text-[14px] font-medium">
                  {atLimit
                    ? "10 of 10 screenshots"
                    : `Drop or paste (Ctrl+V) up to ${remaining} more`}
                </span>
                {!atLimit && (
                  <span className="text-[12px] text-[var(--muted-foreground)]">
                    PNG, JPG, or WebP · 1 to 4+ meals per image
                  </span>
                )}
              </button>
            </div>
          )}
        </div>

        {/* STEP 2 */}
        <div className="space-y-4 border-t border-[var(--border)] pt-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[12px] font-semibold text-[var(--primary-foreground)]">
              2
            </span>
            <h2 className="text-[16px] font-semibold tracking-tight text-[var(--foreground)]">
              Your plan
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="service-select"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Service
              </label>
              <select
                id="service-select"
                value={service}
                onChange={(e) => onChangeService(e.target.value as MealServiceName)}
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              >
                {SERVICES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="weekly-cost-input"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Weekly cost ($)
              </label>
              <input
                id="weekly-cost-input"
                type="number"
                step="0.01"
                min="1"
                required
                value={weeklyCostInput}
                onChange={(e) => onChangeWeeklyCostInput(e.target.value)}
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] tabular-nums text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="meals-per-week-select"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Meals per week
              </label>
              <select
                id="meals-per-week-select"
                value={mealsPerWeek}
                onChange={(e) => onChangeMealsPerWeek(Number(e.target.value))}
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "meal" : "meals"}/wk
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="servings-select"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Servings
              </label>
              <select
                id="servings-select"
                value={servings}
                onChange={(e) => onChangeServings(Number(e.target.value))}
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              >
                {[1, 2, 4, 6].map((s) => (
                  <option key={s} value={s}>
                    {s} {s === 1 ? "serving" : "servings"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Read-only plan summary row */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[var(--muted)] px-3.5 py-2.5 text-[12px]">
            <span className="text-[var(--muted-foreground)]">
              {mealsPerWeek} {mealsPerWeek === 1 ? "meal" : "meals"}/wk · {servings}{" "}
              {servings === 1 ? "serving" : "servings"}
            </span>
            <span className="font-semibold tabular-nums text-[var(--foreground)]">
              {formatUsd(perMeal)} / meal ({formatUsd(perServing)} / serving)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="benchmark-select"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                Grocery benchmark
              </label>
              <select
                id="benchmark-select"
                value={benchmark}
                onChange={(e) => onChangeBenchmark(e.target.value as StoreTier)}
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] text-[var(--foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              >
                {BENCHMARKS.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="zip-input"
                className="block text-[14px] font-medium text-[var(--foreground)]"
              >
                ZIP code
              </label>
              <input
                id="zip-input"
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zipCode}
                onChange={(e) => onChangeZipCode(e.target.value.replace(/\D/g, ""))}
                placeholder="70125"
                className="min-h-11 w-full rounded-[10px] border border-[var(--border)] bg-[var(--background)] px-3 text-[14px] tabular-nums text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isEvaluating}
            className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-[var(--primary)] px-4 text-[14px] font-semibold text-[var(--primary-foreground)] transition-colors hover:bg-[#223b5c] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isEvaluating ? "Evaluating meal value..." : "Evaluate meal value"}
          </button>
        </div>
      </form>

      {warningMessage && (
        <div
          role="status"
          className="mt-3 rounded-xl border border-[var(--ok-border)] bg-[var(--ok-bg)] p-3.5 text-[12px] text-[var(--ok-fg)]"
        >
          {warningMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--bad-border)] bg-[var(--bad-bg)] p-3.5 text-[14px] text-[var(--bad-fg)]"
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onEvaluate}
            className="inline-flex min-h-11 items-center rounded-[10px] border border-[var(--bad-border)] bg-[var(--background)] px-3.5 text-[12px] font-semibold text-[var(--bad-fg)] transition-colors hover:bg-[var(--bad-bg)] focus-visible:ring-3 focus-visible:ring-[var(--ring)]/40 focus-visible:outline-none"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}
