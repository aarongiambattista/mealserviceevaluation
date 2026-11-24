export type MealServiceName =
  | "HelloFresh"
  | "Blue Apron"
  | "Home Chef"
  | "Dinnerly"
  | "EveryPlate"
  | "Factor"
  | "Marley Spoon"
  | "Sunbasket"
  | "Gobble"
  | "Hungryroot"
  | "Other";

export type StoreTier =
  | "average"
  | "aldi"
  | "walmart"
  | "kroger"
  | "traderjoes"
  | "target"
  | "wholefoods";

export type IngredientCategory =
  | "protein"
  | "produce"
  | "dairy"
  | "grains"
  | "pantry"
  | "sauce_spice"
  | "bakery";

export interface ExtractedIngredient {
  id: string;
  rawText: string;
  name: string;
  quantity: number;
  unit: string;
  category: IngredientCategory;
  isPantryStaple?: boolean;
  inferredFromTitle?: boolean;
}

export interface ExtractedMeal {
  mealTitle: string;
  subtitle?: string;
  detectedService?: MealServiceName;
  detectedServings?: number;
  extractionMethod:
    | "gemini-vision"
    | "gemini-text"
    | "openai-vision"
    | "openai-text"
    | "claude-vision"
    | "claude-text"
    | "tesseract-ocr"
    | "culinary-nlp";
  confidence: "high" | "medium";
  notes?: string;
  ingredients: ExtractedIngredient[];
}

export interface PricedIngredient extends ExtractedIngredient {
  matchedProduct: {
    title: string;
    storeName: string;
    packageSizeText: string;
    packagePrice: number;
    regularPrice?: number;
    isPromo?: boolean;
    productUrl?: string;
    imageUrl?: string;
    source: "kroger-live" | "open-prices-live" | "retail-index";
  };
  packagesNeeded: number;
  portionFractionUsed: number; // e.g., 0.625 means 62.5% of 1 retail package
  proRatedCost: number;
  fullPackageCost: number;
}

export type ValueRating = "good" | "ok" | "bad";

export interface ValueEvaluationResult {
  meal: ExtractedMeal;
  plan: {
    service: MealServiceName;
    weeklyCost: number;
    mealsPerWeek: number;
    servingsPerMeal: number;
    storeTier: StoreTier;
    zipCode?: string;
  };
  pricedIngredients: PricedIngredient[];
  totals: {
    serviceMealCost: number;
    serviceCostPerServing: number;
    proRatedGroceryCost: number;
    proRatedCostPerServing: number;
    fullCartGroceryCost: number;
    fullCartCostPerServing: number;
    activeBasis: "prorated" | "fullcart";
    costRatio: number; // serviceMealCost / proRatedGroceryCost
    fullCartRatio: number; // serviceMealCost / fullCartGroceryCost
    grocerySharePercent: number; // (proRatedGroceryCost / serviceMealCost) * 100
    markupDollarsPerMeal: number;
    markupDollarsWeekly: number;
    estimatedAnnualSavings: number;
  };
  verdict: {
    rating: ValueRating;
    label: "Good Value" | "OK Value" | "Bad Value";
    headline: string;
    explanation: string;
    fullCartNote: string;
  };
  infrastructureUsed: {
    analyzer: string;
    pricingSources: string[];
    cacheHits: number;
    liveLookups: number;
  };
}

export interface MultiMealEvaluationResponse extends ValueEvaluationResult {
  evaluations: ValueEvaluationResult[];
  totalMealsDetected: number;
  aiWarning?: string;
}

export type AiProviderPreference =
  | "auto"
  | "gemini"
  | "openai"
  | "claude"
  | "local";

export const DEFAULT_GEMINI_API_KEY = process.env.NEXT_PUBLIC_DEFAULT_GEMINI_API_KEY || "";

export interface ApiKeysOverride {
  preferredAiProvider?: AiProviderPreference;
  geminiApiKey?: string;
  geminiClearedByUser?: boolean;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  krogerClientId?: string;
  krogerClientSecret?: string;
}
