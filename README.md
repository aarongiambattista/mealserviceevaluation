# Meal Kit Value — Meal Delivery vs. Grocery Store Value Evaluator

Evaluate whether meals from **HelloFresh, Blue Apron, Home Chef, Dinnerly, EveryPlate, Factor, Marley Spoon, and Sunbasket** are **Good Value**, **OK Value**, or **Bad Value** compared to buying comparable ingredients from online grocery store sources.

## Features
- **Up to 10 Screenshots & Multi-Card Auto-Splitting**: Upload, drag-and-drop, or `Ctrl+V` up to 10 screenshots at once. Each screenshot is automatically analyzed for 1 to 4+ meal cards (splitting multi-meal grid screenshots cleanly and filtering out food-photo OCR artifacts), displaying each meal's valuation in its own tab.
- **Smart Portion & Menu-Card Decomposition**: Parses exact quantities (`10 oz Chicken Breast`, HelloFresh 2-line DOM pastes, Unicode fractions `½ cup`) *and* decomposes title-only menu cards into realistic portioned ingredients scaled to your serving count.
- **3-Tier Online Grocery Pricing Pipeline**:
  1. **Kroger Official Products API** (live US regular & promo shelf prices by ZIP code)
  2. **Open Food Facts — Open Prices REST API** (live zero-auth USD supermarket receipts)
  3. **Multi-Banner US Retail Grocery Index** (ALDI, Walmart, Kroger, Trader Joe's, Target, Whole Foods) with unit-to-package pro-rating
- **Dual Value Perspective**: Compare against **Portioned Ingredient Value** (exact share of each package used) or **Full-Package Cart Checkout** (register total if buying every full container from scratch).

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Optional free API keys (`GEMINI_API_KEY`, `KROGER_CLIENT_ID`, `KROGER_CLIENT_SECRET`) can be entered in `.env.local` (see `.env.example`) or directly in the UI's **API Keys** modal.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the complete infrastructure specification and monthly cost breakdown.
