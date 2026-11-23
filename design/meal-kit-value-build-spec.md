# Meal Kit Value — Build Spec

Redesign of the Meal Kit Value evaluator. Hand this file to Claude Code (or any developer) to build the UI. The visual reference is the Design canvas "Meal Kit Value" (`Main.dc.html`).

## 1. Goal

Let a user compare a meal-kit plan (HelloFresh, Blue Apron, Home Chef, Dinnerly) against what the same ingredients cost at a grocery store, one meal at a time, and see a clear Good / OK / Bad value verdict.

## 2. Stack

- React 19 + TypeScript, Vite (or Next.js App Router)
- Tailwind CSS v4 (CSS-first config, `@theme inline`)
- shadcn/ui (v4, Base UI primitives): `Button`, `Card`, `Badge`, `Tabs`, `ToggleGroup`, `Input`, `Label`, `Select`, `Textarea`, `Table`, `Progress`
- `lucide-react` for icons (scale, plus, upload)
- Font: Inter (400/500/600/700) from Google Fonts
- No state library needed; local `useState` / `useMemo` is enough

Setup:

```bash
pnpm create vite meal-kit-value --template react-ts
cd meal-kit-value && pnpm add tailwindcss @tailwindcss/vite lucide-react
pnpm dlx shadcn@latest init
pnpm dlx shadcn@latest add button card badge tabs toggle-group input label select textarea table progress
```

## 3. Design tokens

Follows the Momentive Shadcn UI design system (navy primary, neutral grays, 10 px radius, single-layer borders, no gradients).

```css
:root {
  --radius: 0.625rem;
  --background: #ffffff;
  --foreground: #09090b;
  --primary: #172A43;            /* brand navy: buttons, step badges, pack bars */
  --primary-foreground: #ffffff;
  --muted: #f4f4f5;
  --muted-foreground: #52525b;   /* 4.5:1+ on white and on --muted-surface */
  --surface: #fafafa;            /* table header, tab strip */
  --border: #e4e4e4;
  --font-sans: "Inter", system-ui, sans-serif;

  /* Value verdict colors (semantic, data only) */
  --good-fg: #047857; --good-bg: #ecfdf5; --good-border: #a7f3d0; --good-solid: #047857; --good-dot: #10b981;
  --ok-fg:   #92400e; --ok-bg:   #fffbeb; --ok-border:   #fde68a; --ok-solid:   #b45309; --ok-dot:   #f59e0b;
  --bad-fg:  #be123c; --bad-bg:  #fff1f2; --bad-border:  #fecdd3; --bad-solid:  #be123c; --bad-dot:  #f43f5e;
}
```

Type scale: 12 / 14 / 16 / 24 / 30 / 56 px. Headings use `tracking-tight`. Sentence case everywhere. No emoji; icons are stroke SVG (lucide).

Rules: cards are `rounded-xl border` on a white page (no shadow); focus ring is `focus-visible:ring-3 ring-ring/50`; hover is a background fill, never a glow; all interactive targets are at least 44 px tall.

## 4. Layout

Page is fluid, content max width 1360 px, 32 px side padding.

```
Header (64 px)         logo mark + name | About · Infrastructure · API keys
Intro                  H1 + one-line subhead
About panel            collapsible (toggled by About)
Examples row           "Try an example" + 3 chips
Two-column row (wrap)
  Left   InputPanel    flex 1 1 340px, max 440px
  Right  Results       flex 999 1 560px, min-w-0
    VerdictCard        tab strip + body
    IngredientTable
```

Below about 900 px the two columns stack (input first). Tabs wrap to multiple rows. The ingredient table scrolls horizontally inside its card (min width 760 px).

## 5. Components

### Header
36 px navy rounded square with a scale icon, "Meal Kit Value" (16/600), "Meal delivery vs. grocery evaluator" (12, muted). Right: three `Button variant="outline"` / `ghost`. "About" toggles the About panel; the other two are placeholders.

### ExampleChips
Pill buttons with a colored dot: Dinnerly · Salmon (good), HelloFresh · Parm chicken (ok), Blue Apron · Veggie pasta (bad). Clicking loads a canned example into the form and results.

### InputPanel (Card)
Step 1 "Add your meals" (numbered navy circle):
- `ToggleGroup` / segmented control: "Paste text" | "Screenshots · n/10"
- Screenshots mode: 2-column grid of thumbnail cards (preview, file name, optional remove), plus a dashed drop zone ("Drop or paste (Ctrl+V) up to N more"). Accept up to 10 images, paste from clipboard.
- Text mode: `Textarea` (8 rows) with label "Meal text".

Step 2 "Your plan":
- `Select` Service; `Input type=number` Weekly cost ($, default 105.52)
- Read-only summary row: "4 meals/wk · 2 servings" and "$X / meal ($Y / serving)", where meal = weekly cost ÷ meals per week
- `Select` Grocery benchmark (US grocery avg + live receipts, Kroger live pricing, Walmart) and `Input` ZIP code
- Primary `Button` "Evaluate meal value" (full width, 48 px)

Meals per week and servings should become inputs once the parser supplies them; they are fixed at 4 and 2 in the reference.

### VerdictCard
Top strip (`--surface` background, bottom border):
- Left: "4 meals evaluated" (12, uppercase, tracked). Right: "All 4: $A grocery vs. $B service (R.RRx avg)".
- Tabs: one per meal, equal-width, wrap at 200 px. Each shows a verdict dot, "n. Meal title" (truncated) and a ratio pill (verdict bg and fg). The active tab is white with a border that merges into the body.

Body:
1. Header row: solid verdict badge (GOOD VALUE / OK VALUE / BAD VALUE), outline badge "Service · 2 servings", `h2` meal title (24/700), subtitle (14, muted). Right: segmented control "Portioned value" | "Full-pack checkout".
2. Ratio hero (bordered, tinted with the verdict bg and border): large ratio (56/700, verdict fg) with caption "service ÷ grocery cost"; to its right a one-line headline, a one-sentence description, and the gauge.
3. Gauge: 12 px pill track in three zones (green 0.8–1.75x = 31.7%, amber 1.75–2.75x = 33.3%, red 2.75–3.8x+ = rest), a dark marker with white outline at the meal's position, tick labels 0.8x · 1.75x · 2.75x · 3.8x+.
4. Four metric tiles (auto-fit grid, min 200 px): Service meal, Grocery cost (verdict colored), Ingredient share, Kit markup / meal.

### IngredientTable (Card)
Header: title "Grocery ingredient breakdown", helper text, buttons "Add item" and "Edit quantities".
Columns: Meal ingredient (name + quantity) · Grocery match (item + store) · Pack used (6 px bar + %) · Portion · Full pack.
Grid: `minmax(0,2.2fr) minmax(0,2.2fr) minmax(0,1.6fr) 96px 96px`, 16 px gap, 14 px row padding.
The column that matches the active basis is emphasized (semibold, verdict color); the other is regular and muted.
Footer row: "Total comparable grocery cost · 2 servings" with portion and full-pack totals.

## 6. Logic

```ts
type Verdict = "good" | "ok" | "bad";

const verdictOf = (ratio: number): Verdict =>
  ratio <= 1.75 ? "good" : ratio <= 2.75 ? "ok" : "bad";

perMeal      = weeklyCost / mealsPerWeek;
portionTotal = sum(rows.portionPrice);
packTotal    = sum(rows.packPrice);
cost         = basis === "full" ? packTotal : portionTotal;
ratio        = perMeal / cost;
share        = cost / perMeal;               // "ingredient share"
markup       = perMeal - cost;               // show sign, e.g. +$10.73
packUsedPct  = portionPrice / packPrice;     // per-row bar
gaugePos     = clamp((ratio - 0.8) / 3.0, 0.03, 0.97);
avgRatio     = weeklyCost / sum(cost across meals);
```

Copy by verdict:
- good: "Low convenience markup, strong meal kit value."
- ok: "Moderate convenience premium, fair if it saves a store trip."
- bad: "High markup, you are paying well above ingredient cost."

Description: "Comparable ingredients cost $X at the store {for the portions used | if you buy every full pack} vs. $Y on your plan."

Changing the weekly cost or the basis recomputes every tab, the verdict, the totals and the gauge live.

## 7. Data model

```ts
interface IngredientRow {
  name: string; quantity: string;
  store: string; item: string;        // e.g. "Kroger live", "12 oz bag"
  portionPrice: number; packPrice: number;
}
interface Meal {
  title: string; subtitle: string; rows: IngredientRow[];
}
```

Pricing sources to wire up later: Kroger live pricing, Open Food Facts / Open Prices receipts, US retail index. Screenshot-to-meal parsing (one card per meal, up to 10 images) is a backend concern; the UI only needs the resulting `Meal[]`.

### Sample data (reference build)

Weekly cost $105.52, 4 meals, $26.38 per meal.

| Meal | Portion total | Full-pack total | Ratio (portioned) | Verdict |
|---|---|---|---|---|
| Pesto Shrimp Linguine with Lemony Panko Topping | $15.65 | $21.04 | 1.69x | Good |
| Greek Turkey Grain Bowls with Tzatziki | $10.97 | $18.54 | 2.40x | OK |
| Braised Pork Sausage & White Beans | $9.81 | $18.04 | 2.69x | OK |
| Iranian-Inspired Butternut Squash Stew | $6.96 | $16.03 | 3.79x | Bad |

Full ingredient rows are in the `MEALS` constant of `Main.dc.html`. Note: in the original spec the aggregate line read "$41.79 grocery (2.52x avg)"; the per-meal figures sum to $43.39, so the redesign computes the aggregate (2.43x). The Pesto rows were adjusted so they sum to the stated $15.65.

## 8. States

- Empty: no meals yet. Tabs and results are hidden; show the input panel and examples only.
- Loading: after "Evaluate meal value", show skeletons for the tab strip, ratio hero and table rows; disable the button.
- Error: inline destructive text under the input panel when parsing or pricing fails, with a retry.
- Single meal: hide the tab strip; keep the "1 meal evaluated" line.
- Over 10 screenshots: disable the drop zone and show "10 of 10 screenshots".

## 9. Accessibility

- Real `<button>`, `<label for>`, `<input>`; icon-only buttons need `aria-label`.
- Tabs use `role="tablist"` / `role="tab"` / `aria-selected` (shadcn `Tabs` does this) and arrow-key navigation.
- Verdict is never color alone: it also appears as text (GOOD VALUE) and as the ratio number.
- All text meets 4.5:1 contrast (muted text is `#52525b`, verdict text colors are the dark `-fg` shades).
- Minimum 44 px target height for buttons, selects and inputs.
- Gauge marker gets `role="img"` with `aria-label="Ratio 1.69x, good value"`.

## 10. Suggested file structure

```
src/
  components/
    Header.tsx
    ExampleChips.tsx
    InputPanel.tsx
    VerdictCard.tsx        (tabs, hero, gauge, metric tiles)
    IngredientTable.tsx
  lib/
    value.ts               (verdictOf, ratio math, formatters)
    sample-data.ts
  types.ts
  App.tsx
  index.css                (tokens above)
```

## 11. Acceptance checklist

- [ ] Layout matches the canvas at 1440, 768 and 390 px with no horizontal page scroll
- [ ] Switching tabs updates verdict, hero, tiles and table
- [ ] Portioned / Full-pack toggle recomputes ratios and verdicts everywhere, including tab pills
- [ ] Editing weekly cost recomputes everything live
- [ ] Thresholds: 1.75 and 2.75 are the exact cut points
- [ ] Contrast and keyboard checks pass (tab order, focus rings, arrow keys on tabs)
