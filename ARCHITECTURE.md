# Infrastructure & System Architecture — Meal Kit Value

## Overview

Meal Kit Value evaluates whether a meal delivery plan (HelloFresh, Blue Apron, Home Chef, Dinnerly, EveryPlate, Factor, etc.) is **Good Value**, **OK Value**, or **Bad Value** by extracting 1 or more meals from up to 10 screenshots or pasted text and matching them against comparable online grocery store items.

```mermaid
flowchart LR
    subgraph Client["Browser (Next.js React 19 UI)"]
        A["Screenshot Dropzone / Paste Box"]
        B["Plan Inputs (Weekly $, Meals/Wk, Servings)"]
        C["Interactive Value Verdict & Ingredient Table"]
    end

    subgraph Server["Next.js Serverless API Routes"]
        D["/api/analyze<br/>Vision + Culinary NLP"]
        E["/api/reprice<br/>Unit Normalizer & Ratio Engine"]
    end

    subgraph Vision["Meal Extraction Tier"]
        F["Primary: Gemini 2.5 Flash Vision API<br/>(Structured JSON Schema)"]
        G["Zero-Key Fallback: Tesseract.js OCR<br/>+ Culinary Dish Decomposer"]
    end

    subgraph Pricing["3-Tier Grocery Pricing Pipeline"]
        H["Cache: Upstash Redis (Prod)<br/>or Node 24 SQLite (Local)"]
        I["Tier 1: Kroger Official Products API<br/>(Live US Shelf & Promo Prices)"]
        J["Tier 2: Open Food Facts Open Prices API<br/>(Live Crowdsourced USD Receipts)"]
        K["Tier 3: Multi-Store US Retail Index<br/>(Walmart, Aldi, Kroger, Target, TJ's, WF)"]
    end

    A & B --> D
    D --> F & G
    D --> E
    E <--> H
    E --> I & J & K
    E --> C
```

---

## Decided Infrastructure Stack

| Layer | Chosen Technology | Why This Choice | Est. Monthly Cost (MVP -> 10k evals/mo) |
| :--- | :--- | :--- | :--- |
| **Frontend + Backend Runtime** | **Next.js 15 (App Router, TypeScript, Tailwind v4)** on **Vercel** | Single codebase for UI + backend API routes; native streaming, zero server maintenance. | **$0/mo** (Hobby) -> **$20/mo** (Pro) |
| **Screenshot Vision & Meal Parsing** | **Google Gemini 2.5 Flash API** (`gemini-2.5-flash`) + **Tesseract.js** local fallback | Best price-to-vision accuracy on the market (~$0.0004 per screenshot), enforces strict JSON output schemas, and infers portioned ingredients from menu-card titles when quantities aren't printed. | **$0/mo** (Free tier) -> **~$4/mo** at 10k images |
| **Live Grocery Store API (Primary)** | **Kroger Developer API** (`api.kroger.com`) | The **only** major US supermarket chain offering an official, free, legal REST API with real-time store-level regular & promo pricing across Kroger, Ralphs, Fred Meyer, King Soopers, Harris Teeter, Fry's, QFC, and Smith's. (Walmart & Target block scrapers behind bot walls / partner gates.) | **$0/mo** (Free developer tier) |
| **Live Open Receipt API (Secondary)** | **Open Food Facts — Open Prices API** (`prices.openfoodfacts.org`) | 100% open, no-auth REST API returning crowdsourced USD grocery receipt prices across US retailers (ShopRite, Trader Joe's, Aldi, Costco, Walmart). | **$0/mo** (Open source / ODbL) |
| **Baseline Grocery Normalization** | **Built-in Multi-Banner US Retail Catalog + Unit Converter** | Converts culinary quantities (`2 cloves garlic`, `10 oz chicken breast`, `2 tbsp sour cream`) into both **Pro-Rated Portion Cost** and **Full-Package Checkout Cost** across Aldi, Walmart, Kroger, Trader Joe's, Target, and Whole Foods. | **$0/mo** (Bundled in-memory) |
| **Price Cache Database** | **Upstash Serverless Redis** (Prod) / **Node `node:sqlite`** (Local) | Caches `(ingredient, store, zip)` lookups for 24 hours so common ingredients (`chicken breast`, `jasmine rice`, `garlic`, `broccoli`) resolve in <5ms and protect Kroger API rate limits. | **$0/mo** (Upstash Free Tier: 10k cmds/day) |
| **Image Storage** | **Stateless Ephemeral Memory (None)** | Screenshots are resized client-side (`<= 1600px`) and sent inline over HTTPS to `/api/analyze` without saving user screenshots to S3/R2. Zero storage bills, no CORS buckets, better privacy. | **$0/mo** |

**Total Infrastructure Cost:** **$0/month** for personal/MVP usage (up to ~3,000+ meal evaluations/month), scaling to **~$25/month** at 10,000+ evaluations/month.

---

## Value Ratio Methodology

For a meal plan costing $W$ per week with $M$ meals/week and $S$ servings/meal:

1. **Service Cost per Meal**: $C_{\text{service}} = \frac{W}{M}$ (and per serving: $\frac{W}{M \cdot S}$)
2. **Estimated Grocery Cost**:
   - **Pro-Rated Portion Cost ($C_{\text{portion}}$)**: Exact fraction of each retail package consumed by the recipe (plus minimal pantry staple allowance). Best measure of true food value.
   - **Full-Package Cart Cost ($C_{\text{cart}}$)**: Out-of-pocket register total if buying every full package from scratch with zero pantry stock.
3. **Markup Ratio ($R = \frac{C_{\text{service}}}{C_{\text{grocery}}}$)**:
   - **Good Value ($R \le 1.75\times$)**: Meal kit charges $\le 75\%$ over raw portioned grocery cost (often matching or beating full-package cart checkout). Delivery, zero food waste, and prep convenience make this a strong deal.
   - **OK Value ($1.75\times < R \le 2.75\times$)**: Standard meal-kit convenience markup over raw portioned groceries, roughly on par with buying full retail packages at the supermarket.
   - **Bad Value ($R > 2.75\times$)**: Paying more than $2.75\times$ raw ingredient value — typically inexpensive pasta, rice, bean, or veggie meals priced at premium entrée rates.
