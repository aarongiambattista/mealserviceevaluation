"use client";

import React from "react";
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  KeyRound,
  Layers,
  Scale,
  Server,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import {
  AiProviderPreference,
  ApiKeysOverride,
  DEFAULT_GEMINI_API_KEY,
} from "@/lib/types";

export interface ServerStatus {
  geminiServerConfigured: boolean;
  openaiServerConfigured?: boolean;
  anthropicServerConfigured?: boolean;
  krogerServerConfigured: boolean;
  openPricesLiveEnabled: boolean;
  cacheBackend: string;
  runtime: string;
}

export function AboutModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <BookOpen className="h-3.5 w-3.5" />
              Guide, Value Criteria &amp; Data Sources
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-zinc-900">
              About Meal Kit Value
            </h2>
            <p className="text-sm text-zinc-500">
              How we evaluate meals from HelloFresh, Blue Apron, Home Chef, Dinnerly, EveryPlate, Factor &amp; more against real supermarket prices.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close About modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-zinc-700">
          {/* 1. HOW TO USE */}
          <section className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-zinc-900">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              1. How to Use the Site
            </h3>
            <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-xs leading-relaxed text-zinc-600">
              <li>
                <strong>Upload Screenshots (Up to 10) or Copy/Paste Text:</strong>{" "}
                Switch to <em>Screenshots</em> to upload, drag-and-drop, or press <kbd className="rounded bg-zinc-200 px-1 py-0.5 font-mono text-[10px]">Ctrl+V</kbd> to add up to <strong>10 images</strong>. A single screenshot can contain <strong>1 meal card or a multi-card grid (e.g., all 4 meals in your box)</strong> — our card splitter separates each meal automatically and displays each meal&apos;s valuation in its own tab.
              </li>
              <li>
                <strong>Menu Cards OR Full Recipes Work:</strong>{" "}
                If your screenshot/text lists exact ingredient weights (<code className="rounded bg-zinc-200/70 px-1">10 oz Chicken Breast</code>), those exact quantities are priced. If it only shows a weekly menu card title &amp; subtitle (<code className="rounded bg-zinc-200/70 px-1">Pesto Shrimp Linguine with Lemony Panko Topping</code>), standard meal-kit portions are inferred and scaled to your serving count.
              </li>
              <li>
                <strong>Enter Your Plan Cost &amp; Servings:</strong>{" "}
                Set your weekly box total, meals per week, and servings per meal so we compute your exact cost per meal (<code className="rounded bg-zinc-200/70 px-1">Weekly Cost &divide; Meals/Week</code>).
              </li>
              <li>
                <strong>Compare Stores &amp; Fine-Tune Ingredients:</strong>{" "}
                Switch grocery benchmarks (ALDI, Walmart, Kroger, Trader Joe&apos;s, Target, Whole Foods) or click <em>Edit Quantities</em> on any meal tab to adjust items.
              </li>
            </ol>
          </section>

          {/* 2. VALUE CRITERIA */}
          <section className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-zinc-900">
              <Scale className="h-4 w-4 text-indigo-600" />
              2. Good, OK (Medium), and Bad Value Criteria
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              For each meal, we calculate the <strong>Service-to-Grocery Cost Ratio</strong>:{" "}
              <code className="rounded bg-zinc-200/80 px-1.5 py-0.5 font-semibold text-zinc-800">
                Ratio = Service Cost per Meal &divide; Comparable Grocery Portion Cost
              </code>
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
                <div className="inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase">
                  Good Value (&lt; 2.0x)
                </div>
                <p className="mt-2 text-xs leading-relaxed text-emerald-950">
                  Your meal kit charges <strong>under 2x</strong> raw portioned grocery ingredients — and often matches or beats full-package checkout at the store. Once doorstep delivery, recipe curation, and zero spoiled leftovers are factored in, this is a strong deal.
                </p>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <div className="inline-block rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-zinc-950 uppercase">
                  OK Value (2.0x – 3.5x)
                </div>
                <p className="mt-2 text-xs leading-relaxed text-amber-950">
                  Moderate convenience markup typical of mainstream chicken, pork, or turkey meal kits. Usually close to break-even with buying full packages from scratch at the supermarket; worthwhile if saving a store trip matters to you.
                </p>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3">
                <div className="inline-block rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase">
                  Bad Value (&ge; 3.5x)
                </div>
                <p className="mt-2 text-xs leading-relaxed text-rose-950">
                  Heavy markup — paying <strong>3.5x or more</strong> above raw food cost. Most common when premium meal plans charge full entrée prices (\$24–\$30+) for inexpensive pasta, rice, chickpea, or veggie dishes.
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-600">
              <strong>Portioned Value vs. Full-Pack Checkout:</strong> Meal kits send exact recipe amounts (e.g., <em>2 tbsp Tzatziki</em>, <em>1.5 oz Parmesan</em>), whereas supermarkets sell full containers (<em>8 oz tub</em>, <em>5 oz tub</em>). Use the toggle on any meal card to compare against either <strong>pro-rated portion cost</strong> (default) or <strong>full-package register checkout</strong>.
            </div>
          </section>

          {/* 3. DATA SOURCES */}
          <section className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <h3 className="flex items-center gap-2 text-base font-bold text-zinc-900">
              <Store className="h-4 w-4 text-amber-600" />
              3. Grocery Store Data Sources
            </h3>
            <ul className="mt-2 space-y-2 text-xs leading-relaxed text-zinc-600">
              <li>
                • <strong>Kroger Official Products API (Live):</strong> Real-time regular and promotional shelf pricing localized by ZIP code across Kroger-family banners (Kroger, Ralphs, Fred Meyer, King Soopers, Harris Teeter, Fry&apos;s, Smith&apos;s, QFC) when free Kroger API credentials are connected.
              </li>
              <li>
                • <strong>Open Food Facts — Open Prices API (Live):</strong> Open-source crowdsourced USD supermarket receipt prices from US grocery shoppers.
              </li>
              <li>
                • <strong>Multi-Banner US Retail Grocery Index:</strong> Curated package sizes, culinary density conversions, and store-tier price multipliers across <strong>ALDI</strong>, <strong>Walmart Supercenter</strong>, <strong>Kroger</strong>, <strong>Trader Joe&apos;s</strong>, <strong>Target (Good &amp; Gather)</strong>, and <strong>Whole Foods 365</strong>.
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}

export function InfrastructureModal({
  open,
  onClose,
  status,
  activeAiLabel,
  hasClientKroger,
}: {
  open: boolean;
  onClose: () => void;
  status: ServerStatus | null;
  activeAiLabel: string | null;
  hasClientKroger: boolean;
}) {
  if (!open) return null;

  const krogerActive = Boolean(status?.krogerServerConfigured || hasClientKroger);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
              <Server className="h-3.5 w-3.5" />
              System Architecture &amp; Live Status
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-zinc-900">
              Infrastructure Powering Meal Kit Value
            </h2>
            <p className="text-sm text-zinc-500">
              Designed for \$0/month MVP launch scaling cleanly to 10k+ meal evaluations/month.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3.5">
          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-semibold text-zinc-900">
                <Layers className="h-4 w-4 text-indigo-600" />
                1. Full-Stack Compute — Next.js 15 Serverless
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                Active ({status?.runtime || "Node.js"})
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              Unified React 19 UI + <code className="rounded bg-zinc-200/70 px-1">/api/analyze</code> &amp; <code className="rounded bg-zinc-200/70 px-1">/api/reprice</code> endpoints. Up to 10 screenshots are split &amp; processed ephemerally in memory — <strong>no S3/R2 storage bucket required</strong>.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-semibold text-zinc-900">
                <Sparkles className="h-4 w-4 text-amber-600" />
                2. Multi-Meal Vision — Gemini / ChatGPT / Claude + Local OCR
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  activeAiLabel
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {activeAiLabel || "Card Splitter + OCR Active"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              Supports <strong>Google Gemini 2.5 Flash</strong>, <strong>ChatGPT (OpenAI GPT-4o mini)</strong>, and <strong>Anthropic Claude Sonnet</strong> for multimodal screenshot extraction, falling back automatically to our <strong>Canvas Gutter Card Splitter + Tesseract WASM OCR + Culinary NLP</strong> with zero API keys.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-semibold text-zinc-900">
                <ShoppingCart className="h-4 w-4 text-emerald-600" />
                3. 3-Tier Grocery Store Pricing Pipeline
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                {krogerActive ? "Kroger Live + Open Prices" : "Open Prices USD + Retail Index"}
              </span>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-zinc-600">
              <li>
                • <strong>Tier 1 — Kroger Official Developer API:</strong>{" "}
                {krogerActive ? "Connected!" : "Ready (optional free key)"} Real-time localized regular &amp; promo shelf pricing.
              </li>
              <li>
                • <strong>Tier 2 — Open Food Facts (Open Prices API):</strong> Live zero-auth crowdsourced USD supermarket receipts.
              </li>
              <li>
                • <strong>Tier 3 — Normalized US Retail Index:</strong> 50+ culinary staple profiles across ALDI, Walmart, Kroger, Trader Joe&apos;s, Target &amp; Whole Foods.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-semibold text-zinc-900">
                <Database className="h-4 w-4 text-sky-600" />
                4. Caching Layer — SQLite (Local) / Upstash Redis (Serverless)
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                Active
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
              Currently running: <code className="rounded bg-zinc-200/70 px-1.5 py-0.5">{status?.cacheBackend || "Node SQLite"}</code>.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-950 px-4 py-3 text-xs text-emerald-100">
          <span className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-400" />
            See <code className="text-white">ARCHITECTURE.md</code> in project root for full deployment specs.
          </span>
          <button
            onClick={onClose}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-emerald-950 transition hover:bg-emerald-400"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export function ApiKeysModal({
  open,
  onClose,
  keys,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  keys: ApiKeysOverride;
  onSave: (updated: ApiKeysOverride) => void;
}) {
  const resolveDefaultGemini = (k: ApiKeysOverride) =>
    k.geminiClearedByUser ? k.geminiApiKey || "" : k.geminiApiKey || DEFAULT_GEMINI_API_KEY;

  const [preferredAi, setPreferredAi] = React.useState<AiProviderPreference>(
    keys.preferredAiProvider || "auto"
  );
  const [geminiKey, setGeminiKey] = React.useState(resolveDefaultGemini(keys));
  const [openaiKey, setOpenaiKey] = React.useState(keys.openaiApiKey || "");
  const [anthropicKey, setAnthropicKey] = React.useState(keys.anthropicApiKey || "");
  const [krogerId, setKrogerId] = React.useState(keys.krogerClientId || "");
  const [krogerSecret, setKrogerSecret] = React.useState(keys.krogerClientSecret || "");

  React.useEffect(() => {
    setPreferredAi(keys.preferredAiProvider || "auto");
    setGeminiKey(resolveDefaultGemini(keys));
    setOpenaiKey(keys.openaiApiKey || "");
    setAnthropicKey(keys.anthropicApiKey || "");
    setKrogerId(keys.krogerClientId || "");
    setKrogerSecret(keys.krogerClientSecret || "");
  }, [keys, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
              <KeyRound className="h-3.5 w-3.5" />
              Live AI &amp; Grocery Integrations
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-zinc-900">
              AI Vision (Gemini, ChatGPT, Claude) &amp; Kroger Pricing
            </h2>
            <p className="text-xs text-zinc-500">
              A default Google Gemini key is pre-filled for everyone out of the box. You can override it anytime with your own Gemini, ChatGPT, or Claude key.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-zinc-800">
              Preferred Vision / Parsing Engine
            </label>
            <select
              value={preferredAi}
              onChange={(e) => setPreferredAi(e.target.value as AiProviderPreference)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900 focus:border-emerald-600 focus:outline-hidden"
            >
              <option value="auto">Auto (Default Gemini Flash, or custom key if entered)</option>
              <option value="gemini">Google Gemini (Gemini 3.x Flash Vision)</option>
              <option value="openai">ChatGPT / OpenAI (gpt-4o-mini Vision)</option>
              <option value="claude">Claude / Anthropic (claude-sonnet-4-5 Vision)</option>
              <option value="local">Local OCR Only (Disable Cloud AI)</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800">
                Google Gemini API Key{" "}
                <span className="font-normal text-emerald-700">
                  {geminiKey === DEFAULT_GEMINI_API_KEY
                    ? "(Default key active)"
                    : geminiKey
                    ? "(Custom key)"
                    : ""}
                </span>
              </label>
              <div className="flex items-center gap-3">
                {geminiKey !== DEFAULT_GEMINI_API_KEY && (
                  <button
                    type="button"
                    onClick={() => setGeminiKey(DEFAULT_GEMINI_API_KEY)}
                    className="text-xs font-medium text-zinc-600 underline hover:text-zinc-900"
                  >
                    Restore default
                  </button>
                )}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                >
                  Google AI Studio <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AQ... or AIzaSy..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800">
                OpenAI (ChatGPT) API Key
              </label>
              <a
                href="https://platform.openai.com/api-keys"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
              >
                OpenAI Keys <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              type="password"
              value={openaiKey}
              onChange={(e) => setOpenaiKey(e.target.value)}
              placeholder="sk-proj-..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800">
                Anthropic (Claude) API Key
              </label>
              <a
                href="https://console.anthropic.com/settings/keys"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
              >
                Anthropic Console <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <input
              type="password"
              value={anthropicKey}
              onChange={(e) => setAnthropicKey(e.target.value)}
              placeholder="sk-ant-..."
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden"
            />
          </div>

          <div className="border-t border-zinc-100 pt-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800">
                Kroger Developer Client ID &amp; Secret (Live Local Store Prices)
              </label>
              <a
                href="https://developer.kroger.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
              >
                Kroger Portal <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={krogerId}
                onChange={(e) => setKrogerId(e.target.value)}
                placeholder="Client ID"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden"
              />
              <input
                type="password"
                value={krogerSecret}
                onChange={(e) => setKrogerSecret(e.target.value)}
                placeholder="Client Secret"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg bg-zinc-50 p-2.5 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Overrides are stored locally in your browser&apos;s localStorage and sent only to your app&apos;s backend API route.
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setPreferredAi("auto");
              setGeminiKey(DEFAULT_GEMINI_API_KEY);
              setOpenaiKey("");
              setAnthropicKey("");
              setKrogerId("");
              setKrogerSecret("");
              onSave({ geminiApiKey: DEFAULT_GEMINI_API_KEY, geminiClearedByUser: false });
              onClose();
            }}
            className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Reset to Default
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPreferredAi("auto");
                setGeminiKey("");
                setOpenaiKey("");
                setAnthropicKey("");
                setKrogerId("");
                setKrogerSecret("");
                onSave({ geminiClearedByUser: true });
                onClose();
              }}
              className="rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
            >
              Clear All Keys
            </button>
            <button
              type="button"
              onClick={() => {
                const trimmedGemini = geminiKey.trim();
                onSave({
                  preferredAiProvider: preferredAi,
                  geminiApiKey: trimmedGemini || undefined,
                  geminiClearedByUser: !trimmedGemini,
                  openaiApiKey: openaiKey.trim() || undefined,
                  anthropicApiKey: anthropicKey.trim() || undefined,
                  krogerClientId: krogerId.trim() || undefined,
                  krogerClientSecret: krogerSecret.trim() || undefined,
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Save Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
