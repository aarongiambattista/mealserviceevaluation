import { getCachedValue, setCachedValue } from "./cache";
import {
  CatalogItem,
  STORE_MULTIPLIERS,
  computePortionFraction,
  matchCatalogItem,
} from "./grocery-catalog";
import {
  ApiKeysOverride,
  ExtractedIngredient,
  ExtractedMeal,
  MealServiceName,
  PricedIngredient,
  StoreTier,
  ValueEvaluationResult,
  ValueRating,
} from "./types";

interface LiveProductMatch {
  title: string;
  storeName: string;
  packageSizeText: string;
  packagePrice: number;
  regularPrice?: number;
  isPromo?: boolean;
  packageOzOverride?: number;
  imageUrl?: string;
  productUrl?: string;
  source: "kroger-live" | "open-prices-live";
}

let cachedKrogerToken: { token: string; expiresAt: number } | null = null;

async function getKrogerAccessToken(keys?: ApiKeysOverride): Promise<string | null> {
  const clientId = keys?.krogerClientId || process.env.KROGER_CLIENT_ID;
  const clientSecret = keys?.krogerClientSecret || process.env.KROGER_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const now = Date.now();
  if (cachedKrogerToken && cachedKrogerToken.expiresAt > now + 30_000) {
    return cachedKrogerToken.token;
  }

  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch("https://api.kroger.com/v1/connect/oauth2/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials&scope=product.compact",
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access_token: string; expires_in: number };
    cachedKrogerToken = {
      token: data.access_token,
      expiresAt: now + (data.expires_in || 1800) * 1000,
    };
    return cachedKrogerToken.token;
  } catch {
    return null;
  }
}

async function resolveKrogerLocationId(token: string, zipCode?: string): Promise<string> {
  const cleanZip = zipCode && /^\d{5}$/.test(zipCode.trim()) ? zipCode.trim() : "45202";
  const cacheKey = `kroger:loc:${cleanZip}`;
  const cached = await getCachedValue<string>(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://api.kroger.com/v1/locations?filter.zipCode.near=${cleanZip}&filter.limit=1`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (res.ok) {
      const json = (await res.json()) as { data?: Array<{ locationId: string }> };
      const locId = json.data?.[0]?.locationId;
      if (locId) {
        await setCachedValue(cacheKey, locId, 86400 * 7);
        return locId;
      }
    }
  } catch {
    // Fallback to default Cincinnati Kroger store ID
  }
  return "01400943";
}

function parsePackageOzFromSizeText(sizeText?: string): number | undefined {
  if (!sizeText) return undefined;
  const s = sizeText.toLowerCase();
  const lbMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:lb|lbs|pound)/);
  if (lbMatch) return parseFloat(lbMatch[1]) * 16;
  const ozMatch = s.match(/(\d+(?:\.\d+)?)\s*(?:fl\s*)?oz/);
  if (ozMatch) return parseFloat(ozMatch[1]);
  const gMatch = s.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (gMatch) return parseFloat(gMatch[1]) / 28.35;
  return undefined;
}

// Tier 1: Official Kroger Family Real-Time Grocery API
async function lookupKrogerLive(
  searchTerm: string,
  catalogItem: CatalogItem,
  zipCode?: string,
  keys?: ApiKeysOverride
): Promise<LiveProductMatch | null> {
  const token = await getKrogerAccessToken(keys);
  if (!token) return null;

  const locationId = await resolveKrogerLocationId(token, zipCode);
  const query = encodeURIComponent(catalogItem.canonicalName.split("/")[0].trim() || searchTerm);

  try {
    const res = await fetch(
      `https://api.kroger.com/v1/products?filter.term=${query}&filter.locationId=${locationId}&filter.limit=4`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{
        productId?: string;
        description?: string;
        images?: Array<{ perspective?: string; sizes?: Array<{ size?: string; url?: string }> }>;
        items?: Array<{
          size?: string;
          price?: { regular?: number; promo?: number };
        }>;
      }>;
    };

    for (const prod of json.data || []) {
      const item = prod.items?.find((i) => i.price && (i.price.promo || i.price.regular));
      if (!item || !item.price) continue;
      const regular = item.price.regular || 0;
      const promo = item.price.promo && item.price.promo > 0 ? item.price.promo : undefined;
      const activePrice = promo || regular;
      if (activePrice <= 0.15 || activePrice > 45) continue;

      const frontImg =
        prod.images?.find((im) => im.perspective === "front")?.sizes?.find((s) => s.size === "medium")?.url ||
        prod.images?.[0]?.sizes?.[0]?.url;

      return {
        title: prod.description || catalogItem.retailTitle,
        storeName: zipCode ? `Kroger (ZIP ${zipCode})` : "Kroger Live",
        packageSizeText: item.size || catalogItem.packageSizeText,
        packagePrice: Number(activePrice.toFixed(2)),
        regularPrice: promo ? Number(regular.toFixed(2)) : undefined,
        isPromo: Boolean(promo && promo < regular),
        packageOzOverride: parsePackageOzFromSizeText(item.size),
        imageUrl: frontImg,
        productUrl: prod.productId ? `https://www.kroger.com/p/item/${prod.productId}` : undefined,
        source: "kroger-live",
      };
    }
  } catch {
    return null;
  }
  return null;
}

// Tier 2: Open Food Facts — Open Prices REST API (Zero-auth crowdsourced USD supermarket receipts)
async function lookupOpenPricesLive(
  catalogItem: CatalogItem
): Promise<LiveProductMatch | null> {
  if (!catalogItem.openPricesCategoryTag) return null;

  try {
    const url = `https://prices.openfoodfacts.org/api/v1/prices?category_tag=${encodeURIComponent(
      catalogItem.openPricesCategoryTag
    )}&currency=USD&page_size=5`;
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "MealWorthEvaluator/1.0 (https://localhost:3000)",
      },
      signal: AbortSignal.timeout(2600),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      items?: Array<{
        price?: number;
        price_per?: string | null;
        product_name?: string | null;
        product?: {
          product_name?: string;
          product_quantity?: number;
          product_quantity_unit?: string;
          image_url?: string;
        } | null;
        location?: {
          osm_name?: string | null;
          osm_address_city?: string | null;
        } | null;
      }>;
    };

    for (const entry of data.items || []) {
      const price = entry.price;
      if (typeof price !== "number") continue;
      // Sanity filter against bulk wholesale / miskeyed receipt outliers (must be within 0.45x - 2.1x baseline)
      if (price < catalogItem.basePriceUsd * 0.45 || price > catalogItem.basePriceUsd * 2.1) {
        continue;
      }
      const storeLabel = entry.location?.osm_name
        ? `${entry.location.osm_name}${entry.location.osm_address_city ? ` (${entry.location.osm_address_city})` : ""}`
        : "US Supermarket Receipt";
      const prodTitle =
        entry.product?.product_name ||
        entry.product_name ||
        catalogItem.retailTitle;

      let sizeText = catalogItem.packageSizeText;
      let ozOverride: number | undefined;
      if (entry.price_per === "KILOGRAM") {
        // Convert per-kg receipt price to 1 lb (16 oz) US equivalent
        const perLb = Number((price * 0.453592).toFixed(2));
        if (perLb >= 0.5 && perLb <= 25) {
          return {
            title: prodTitle,
            storeName: storeLabel,
            packageSizeText: "1 lb (16 oz)",
            packagePrice: perLb,
            packageOzOverride: 16,
            imageUrl: entry.product?.image_url,
            productUrl: "https://prices.openfoodfacts.org",
            source: "open-prices-live",
          };
        }
      } else if (entry.product?.product_quantity && entry.product?.product_quantity_unit === "g") {
        ozOverride = entry.product.product_quantity / 28.35;
        sizeText = `${ozOverride.toFixed(1)} oz (${entry.product.product_quantity}g)`;
      }

      return {
        title: prodTitle,
        storeName: storeLabel,
        packageSizeText: sizeText,
        packagePrice: Number(price.toFixed(2)),
        packageOzOverride: ozOverride,
        imageUrl: entry.product?.image_url,
        productUrl: "https://prices.openfoodfacts.org",
        source: "open-prices-live",
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function priceSingleIngredient(
  ing: ExtractedIngredient,
  storeTier: StoreTier,
  zipCode?: string,
  keys?: ApiKeysOverride
): Promise<{ priced: PricedIngredient; cacheHit: boolean; liveLookup: boolean }> {
  const catalogItem = matchCatalogItem(ing.name);
  const storeMeta = STORE_MULTIPLIERS[storeTier] || STORE_MULTIPLIERS.average;

  const hasKrogerKeys = Boolean(
    (keys?.krogerClientId && keys?.krogerClientSecret) ||
      (process.env.KROGER_CLIENT_ID && process.env.KROGER_CLIENT_SECRET)
  );

  const cacheKey = `price:v1:${catalogItem.key}:${storeTier}:${hasKrogerKeys ? zipCode || "kroger" : "open"}`;
  let liveMatch = await getCachedValue<LiveProductMatch | { none: true }>(cacheKey);
  let cacheHit = liveMatch !== null;
  let liveLookup = false;

  if (!liveMatch) {
    liveLookup = true;
    // Tier 1: Kroger Live API (when credentials provided and store is average/kroger)
    let fetched: LiveProductMatch | null = null;
    if (hasKrogerKeys && (storeTier === "average" || storeTier === "kroger")) {
      fetched = await lookupKrogerLive(ing.name, catalogItem, zipCode, keys);
    }
    // Tier 2: Open Food Facts Open Prices Live API (when store is average)
    if (!fetched && storeTier === "average") {
      fetched = await lookupOpenPricesLive(catalogItem);
    }
    liveMatch = fetched || { none: true };
    await setCachedValue(cacheKey, liveMatch, 60 * 60 * 12);
  }

  const effectiveCatalog: CatalogItem =
    liveMatch && !("none" in liveMatch) && liveMatch.packageOzOverride
      ? { ...catalogItem, packageQuantityOz: liveMatch.packageOzOverride, unitType: "weight_oz" }
      : catalogItem;

  const { portionFractionUsed, packagesNeeded } = computePortionFraction(
    ing.quantity,
    ing.unit,
    effectiveCatalog
  );

  let matchedProduct: PricedIngredient["matchedProduct"];
  if (liveMatch && !("none" in liveMatch)) {
    matchedProduct = {
      title: liveMatch.title,
      storeName: liveMatch.storeName,
      packageSizeText: liveMatch.packageSizeText,
      packagePrice: liveMatch.packagePrice,
      regularPrice: liveMatch.regularPrice,
      isPromo: liveMatch.isPromo,
      imageUrl: liveMatch.imageUrl,
      productUrl: liveMatch.productUrl,
      source: liveMatch.source,
    };
  } else {
    const adjustedPackagePrice = Number(
      (catalogItem.basePriceUsd * storeMeta.multiplier).toFixed(2)
    );
    matchedProduct = {
      title: catalogItem.retailTitle,
      storeName: storeMeta.storeBanner,
      packageSizeText: catalogItem.packageSizeText,
      packagePrice: adjustedPackagePrice,
      source: "retail-index",
    };
  }

  const proRatedCost = Number(
    Math.max(0.1, matchedProduct.packagePrice * portionFractionUsed).toFixed(2)
  );
  const fullPackageCost = Number(
    (matchedProduct.packagePrice * packagesNeeded).toFixed(2)
  );

  return {
    priced: {
      ...ing,
      isPantryStaple: ing.isPantryStaple ?? catalogItem.isPantryStaple,
      matchedProduct,
      packagesNeeded,
      portionFractionUsed,
      proRatedCost,
      fullPackageCost,
    },
    cacheHit,
    liveLookup,
  };
}

export function computeVerdict(
  serviceMealCost: number,
  proRatedGroceryCost: number,
  fullCartGroceryCost: number,
  service: MealServiceName
): {
  rating: ValueRating;
  label: "Good Value" | "OK Value" | "Bad Value";
  headline: string;
  explanation: string;
  fullCartNote: string;
} {
  const safeGrocery = Math.max(0.5, proRatedGroceryCost);
  const ratio = serviceMealCost / safeGrocery;
  const fullCartDiff = fullCartGroceryCost - serviceMealCost;

  const fullCartNote =
    fullCartDiff >= 0.5
      ? `Buying full-sized packages from scratch at the store would cost $${fullCartGroceryCost.toFixed(2)} upfront ($${fullCartDiff.toFixed(2)} more at checkout, though you keep the leftover ingredients).`
      : `Even buying full grocery packages upfront costs $${fullCartGroceryCost.toFixed(2)} — saving $${Math.abs(fullCartDiff).toFixed(2)} right at the register plus leftover pantry stock.`;

  if (ratio <= 1.75) {
    const diff = serviceMealCost - proRatedGroceryCost;
    return {
      rating: "good",
      label: "Good Value",
      headline:
        ratio <= 1.05
          ? `${service} matches or beats raw grocery store ingredient pricing!`
          : `Low convenience markup (${ratio.toFixed(2)}x ingredient cost) — strong meal kit value.`,
      explanation:
        diff <= 0
          ? `Comparable portioned groceries cost ~$${proRatedGroceryCost.toFixed(2)}, meaning your $${serviceMealCost.toFixed(2)} ${service} meal actually saves $${Math.abs(diff).toFixed(2)} before even factoring in delivery and zero food waste.`
          : `Comparable portioned groceries cost ~$${proRatedGroceryCost.toFixed(2)} vs. $${serviceMealCost.toFixed(2)} on your ${service} plan — just $${diff.toFixed(2)} extra for pre-portioned delivery, recipe curation, and zero spoiled leftovers.`,
      fullCartNote,
    };
  }

  if (ratio <= 2.75) {
    const diff = serviceMealCost - proRatedGroceryCost;
    return {
      rating: "ok",
      label: "OK Value",
      headline: `Moderate convenience premium (${ratio.toFixed(2)}x grocery cost) — fair if it saves a store trip.`,
      explanation: `The raw portioned ingredients cost ~$${proRatedGroceryCost.toFixed(2)} at the grocery store compared to $${serviceMealCost.toFixed(2)} with ${service}. You're paying a $${diff.toFixed(2)} convenience fee for doorstep delivery and exact portioning.`,
      fullCartNote,
    };
  }

  const diff = serviceMealCost - proRatedGroceryCost;
  return {
    rating: "bad",
    label: "Bad Value",
    headline: `High markup (${ratio.toFixed(2)}x grocery cost) — you're overpaying $${diff.toFixed(2)} on inexpensive ingredients.`,
    explanation: `Comparable grocery store ingredients only cost ~$${proRatedGroceryCost.toFixed(2)}, while this meal takes up $${serviceMealCost.toFixed(2)} of your ${service} budget. Tip: reserve meal kit picks for premium proteins (salmon, shrimp, steak, duck) rather than low-cost pasta, grain, or veggie dishes.`,
    fullCartNote,
  };
}

export async function evaluateMealValue(params: {
  meal: ExtractedMeal;
  service: MealServiceName;
  weeklyCost: number;
  mealsPerWeek: number;
  servingsPerMeal: number;
  storeTier: StoreTier;
  zipCode?: string;
  analyzerLabel: string;
  keys?: ApiKeysOverride;
}): Promise<ValueEvaluationResult> {
  const {
    meal,
    service,
    weeklyCost,
    mealsPerWeek,
    servingsPerMeal,
    storeTier,
    zipCode,
    analyzerLabel,
    keys,
  } = params;

  const safeMealsPerWeek = Math.max(1, mealsPerWeek);
  const safeServings = Math.max(1, servingsPerMeal);
  const serviceMealCost = Number((weeklyCost / safeMealsPerWeek).toFixed(2));
  const serviceCostPerServing = Number((serviceMealCost / safeServings).toFixed(2));

  // Price all ingredients concurrently
  const results = await Promise.all(
    meal.ingredients.map((ing) => priceSingleIngredient(ing, storeTier, zipCode, keys))
  );

  const pricedIngredients = results.map((r) => r.priced);
  const cacheHits = results.filter((r) => r.cacheHit).length;
  const liveLookups = results.filter((r) => r.liveLookup).length;

  const proRatedGroceryCost = Number(
    pricedIngredients.reduce((acc, item) => acc + item.proRatedCost, 0).toFixed(2)
  );
  const fullCartGroceryCost = Number(
    pricedIngredients.reduce((acc, item) => acc + item.fullPackageCost, 0).toFixed(2)
  );

  const proRatedCostPerServing = Number((proRatedGroceryCost / safeServings).toFixed(2));
  const fullCartCostPerServing = Number((fullCartGroceryCost / safeServings).toFixed(2));

  const costRatio = Number(
    (serviceMealCost / Math.max(0.5, proRatedGroceryCost)).toFixed(2)
  );
  const fullCartRatio = Number(
    (serviceMealCost / Math.max(0.5, fullCartGroceryCost)).toFixed(2)
  );
  const grocerySharePercent = Math.min(
    150,
    Math.round((proRatedGroceryCost / Math.max(0.5, serviceMealCost)) * 100)
  );

  const markupDollarsPerMeal = Number((serviceMealCost - proRatedGroceryCost).toFixed(2));
  const markupDollarsWeekly = Number((markupDollarsPerMeal * safeMealsPerWeek).toFixed(2));
  const estimatedAnnualSavings = Math.max(0, Math.round(markupDollarsWeekly * 52));

  const verdict = computeVerdict(
    serviceMealCost,
    proRatedGroceryCost,
    fullCartGroceryCost,
    service
  );

  const sourcesSet = new Set<string>();
  for (const item of pricedIngredients) {
    if (item.matchedProduct.source === "kroger-live") sourcesSet.add("Kroger Live Products API");
    if (item.matchedProduct.source === "open-prices-live")
      sourcesSet.add("Open Food Facts (Open Prices USD Receipts)");
    if (item.matchedProduct.source === "retail-index")
      sourcesSet.add(`${STORE_MULTIPLIERS[storeTier].label} Retail Index`);
  }

  return {
    meal,
    plan: {
      service,
      weeklyCost,
      mealsPerWeek: safeMealsPerWeek,
      servingsPerMeal: safeServings,
      storeTier,
      zipCode,
    },
    pricedIngredients,
    totals: {
      serviceMealCost,
      serviceCostPerServing,
      proRatedGroceryCost,
      proRatedCostPerServing,
      fullCartGroceryCost,
      fullCartCostPerServing,
      activeBasis: "prorated",
      costRatio,
      fullCartRatio,
      grocerySharePercent,
      markupDollarsPerMeal,
      markupDollarsWeekly,
      estimatedAnnualSavings,
    },
    verdict,
    infrastructureUsed: {
      analyzer: analyzerLabel,
      pricingSources: Array.from(sourcesSet),
      cacheHits,
      liveLookups,
    },
  };
}
