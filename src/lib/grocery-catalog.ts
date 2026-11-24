import { IngredientCategory, StoreTier } from "./types";

export interface CatalogItem {
  key: string;
  canonicalName: string;
  retailTitle: string;
  keywords: string[];
  category: IngredientCategory;
  openPricesCategoryTag?: string;
  // Standard retail package
  packageQuantityOz: number; // Normalized weight/volume in oz (or count if unitType === 'count')
  packageCount?: number; // e.g., 10 cloves in a garlic bulb, 6 tortillas in a pack, 2 lemons
  unitType: "weight_oz" | "fluid_oz" | "count";
  packageSizeText: string;
  basePriceUsd: number; // Average mainstream US grocery price (Kroger/Target baseline)
  ozPerSingleCount?: number; // e.g., 1 medium carrot = 2.5 oz, 1 potato = 5.5 oz, 1 chicken breast = 6 oz
  isPantryStaple?: boolean;
}

export const STORE_MULTIPLIERS: Record<
  StoreTier,
  { label: string; storeBanner: string; multiplier: number }
> = {
  average: { label: "US Grocery Avg", storeBanner: "Kroger / Walmart Avg", multiplier: 1.0 },
  aldi: { label: "Aldi (Budget)", storeBanner: "ALDI", multiplier: 0.78 },
  walmart: { label: "Walmart", storeBanner: "Walmart Supercenter", multiplier: 0.89 },
  kroger: { label: "Kroger", storeBanner: "Kroger", multiplier: 1.0 },
  traderjoes: { label: "Trader Joe's", storeBanner: "Trader Joe's", multiplier: 0.96 },
  target: { label: "Target", storeBanner: "Target Good & Gather", multiplier: 1.05 },
  wholefoods: { label: "Whole Foods", storeBanner: "Whole Foods 365", multiplier: 1.38 },
};

// Comprehensive US Retail Grocery Catalog covering proteins, produce, dairy, grains, sauces & spices common in meal kits
export const GROCERY_CATALOG: CatalogItem[] = [
  // PROTEINS
  {
    key: "chicken_breast",
    canonicalName: "Boneless Skinless Chicken Breast",
    retailTitle: "Fresh Boneless Skinless Chicken Breasts (1 lb)",
    keywords: ["chicken breast", "chicken cutlets", "chicken breast strips", "chicken tenders", "diced chicken", "chicken"],
    category: "protein",
    openPricesCategoryTag: "en:chicken-breasts",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb pack (16 oz)",
    basePriceUsd: 4.69,
    ozPerSingleCount: 6,
  },
  {
    key: "chicken_thigh",
    canonicalName: "Boneless Skinless Chicken Thighs",
    retailTitle: "Fresh Boneless Skinless Chicken Thighs (1 lb)",
    keywords: ["chicken thigh", "chicken thighs", "dark meat chicken"],
    category: "protein",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb pack (16 oz)",
    basePriceUsd: 4.29,
    ozPerSingleCount: 4.5,
  },
  {
    key: "ground_beef",
    canonicalName: "Lean Ground Beef (85/15)",
    retailTitle: "85% Lean Ground Beef (1 lb)",
    keywords: ["ground beef", "beef mince", "hamburger meat", "beef patty", "beef patties"],
    category: "protein",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb chub (16 oz)",
    basePriceUsd: 6.49,
    ozPerSingleCount: 5,
  },
  {
    key: "steak_sirloin",
    canonicalName: "Top Sirloin / Bavette Steak",
    retailTitle: "USDA Choice Top Sirloin Steak (12 oz)",
    keywords: ["sirloin steak", "bavette steak", "ranch steak", "flank steak", "ny strip", "ribeye", "steak", "beef tenderloin", "sliced steak"],
    category: "protein",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz steak",
    basePriceUsd: 9.49,
    ozPerSingleCount: 6,
  },
  {
    key: "pork_chops",
    canonicalName: "Boneless Pork Chops",
    retailTitle: "Boneless Center-Cut Pork Loin Chops (1 lb)",
    keywords: ["pork chop", "pork chops", "pork loin", "pork tenderloin", "pork roast", "pork cutlet"],
    category: "protein",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb pack (16 oz)",
    basePriceUsd: 4.99,
    ozPerSingleCount: 5.5,
  },
  {
    key: "ground_pork",
    canonicalName: "Ground Pork",
    retailTitle: "Fresh Ground Pork (16 oz)",
    keywords: ["ground pork", "pork sausage", "italian sausage", "chorizo", "sweet italian pork sausage"],
    category: "protein",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "16 oz roll",
    basePriceUsd: 4.79,
    ozPerSingleCount: 4,
  },
  {
    key: "ground_turkey",
    canonicalName: "Lean Ground Turkey (93/7)",
    retailTitle: "93% Lean Ground Turkey (16 oz)",
    keywords: ["ground turkey", "turkey mince"],
    category: "protein",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "16 oz tray",
    basePriceUsd: 5.29,
  },
  {
    key: "bacon",
    canonicalName: "Thick-Cut Bacon",
    retailTitle: "Hardwood Smoked Bacon (12 oz)",
    keywords: ["bacon", "prosciutto", "pancetta", "lardons"],
    category: "protein",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz pack (~12 slices)",
    basePriceUsd: 5.49,
    ozPerSingleCount: 1,
  },
  {
    key: "salmon",
    canonicalName: "Atlantic Salmon Fillets",
    retailTitle: "Fresh Atlantic Salmon Portions (12 oz)",
    keywords: ["salmon", "salmon fillet", "salmon fillets", "trout", "steelhead"],
    category: "protein",
    openPricesCategoryTag: "en:salmon-fillets",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz (2 fillets)",
    basePriceUsd: 9.99,
    ozPerSingleCount: 5.5,
  },
  {
    key: "white_fish",
    canonicalName: "Tilapia / Cod Fillets",
    retailTitle: "Wild Caught Cod / Tilapia Fillets (12 oz)",
    keywords: ["tilapia", "cod", "barramundi", "mahi", "halibut", "haddock", "swai", "white fish"],
    category: "protein",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz pack",
    basePriceUsd: 7.99,
    ozPerSingleCount: 5.5,
  },
  {
    key: "shrimp",
    canonicalName: "Peeled & Deveined Raw Shrimp",
    retailTitle: "Large Peeled & Deveined Tail-Off Shrimp (12 oz)",
    keywords: ["shrimp", "prawns", "scallops"],
    category: "protein",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz bag",
    basePriceUsd: 8.49,
    ozPerSingleCount: 0.5,
  },
  {
    key: "tofu",
    canonicalName: "Extra Firm Tofu",
    retailTitle: "Organic Extra Firm Tofu (14 oz)",
    keywords: ["tofu", "tempeh", "seitan"],
    category: "protein",
    packageQuantityOz: 14,
    unitType: "weight_oz",
    packageSizeText: "14 oz block",
    basePriceUsd: 2.49,
  },
  {
    key: "chickpeas_beans",
    canonicalName: "Canned Beans / Chickpeas",
    retailTitle: "Garbanzo Chickpeas / Black Beans (15.5 oz can)",
    keywords: ["chickpeas", "garbanzo", "black beans", "kidney beans", "cannellini", "white beans", "pinto beans", "lentils"],
    category: "protein",
    packageQuantityOz: 15.5,
    unitType: "weight_oz",
    packageSizeText: "15.5 oz can",
    basePriceUsd: 1.19,
    ozPerSingleCount: 15.5,
  },
  {
    key: "eggs",
    canonicalName: "Large Grade A Eggs",
    retailTitle: "Large Grade A Cage-Free Eggs (12 ct)",
    keywords: ["egg", "eggs"],
    category: "protein",
    packageQuantityOz: 12,
    packageCount: 12,
    unitType: "count",
    packageSizeText: "12 count carton",
    basePriceUsd: 3.49,
  },

  // PRODUCE
  {
    key: "potatoes",
    canonicalName: "Yukon Gold / Russet Potatoes",
    retailTitle: "Yukon Gold Potatoes (3 lb bag)",
    keywords: ["yukon gold", "potato", "potatoes", "red potatoes", "russet potato", "fingerling", "crispy potatoes", " potato wedges"],
    category: "produce",
    openPricesCategoryTag: "en:potatoes",
    packageQuantityOz: 48,
    unitType: "weight_oz",
    packageSizeText: "3 lb bag (48 oz)",
    basePriceUsd: 3.99,
    ozPerSingleCount: 5.5,
  },
  {
    key: "sweet_potato",
    canonicalName: "Sweet Potatoes",
    retailTitle: "Fresh Sweet Potatoes (1 lb)",
    keywords: ["sweet potato", "sweet potatoes", "yam"],
    category: "produce",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb (~2 medium)",
    basePriceUsd: 1.49,
    ozPerSingleCount: 8,
  },
  {
    key: "broccoli",
    canonicalName: "Broccoli Florets",
    retailTitle: "Fresh Broccoli Florets (12 oz bag)",
    keywords: ["broccoli", "broccolini", "broccoli florets"],
    category: "produce",
    openPricesCategoryTag: "en:broccoli",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz bag",
    basePriceUsd: 2.49,
    ozPerSingleCount: 8,
  },
  {
    key: "green_beans",
    canonicalName: "Trimmed Green Beans",
    retailTitle: "Trimmed French Green Beans (12 oz bag)",
    keywords: ["green beans", "haricots verts", "string beans", "snap peas", "snow peas"],
    category: "produce",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz bag",
    basePriceUsd: 2.69,
  },
  {
    key: "carrots",
    canonicalName: "Whole Carrots",
    retailTitle: "Whole Peeled / Organic Carrots (1 lb bag)",
    keywords: ["carrot", "carrots"],
    category: "produce",
    openPricesCategoryTag: "en:carrots",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "1 lb bag (16 oz)",
    basePriceUsd: 1.39,
    ozPerSingleCount: 3,
  },
  {
    key: "zucchini",
    canonicalName: "Zucchini / Butternut Squash",
    retailTitle: "Fresh Zucchini / Cubed Butternut Squash (10 oz)",
    keywords: ["butternut squash", "acorn squash", "delicata squash", "zucchini", "yellow squash", "summer squash"],
    category: "produce",
    packageQuantityOz: 10,
    unitType: "weight_oz",
    packageSizeText: "10 oz pack",
    basePriceUsd: 2.19,
    ozPerSingleCount: 8,
  },
  {
    key: "bell_pepper",
    canonicalName: "Bell Pepper",
    retailTitle: "Red / Yellow Sweet Bell Pepper (1 ct)",
    keywords: ["bell pepper", "red bell pepper", "green bell pepper", "poblano", "poblano pepper", "long green pepper", "sweet pepper"],
    category: "produce",
    packageQuantityOz: 6,
    packageCount: 1,
    unitType: "count",
    packageSizeText: "1 pepper",
    basePriceUsd: 1.29,
    ozPerSingleCount: 6,
  },
  {
    key: "jalapeno",
    canonicalName: "Jalapeno / Chili Pepper",
    retailTitle: "Fresh Jalapeno / Serrano Pepper (1 ct)",
    keywords: ["jalapeno", "jalapeño", "serrano", "chili pepper", "thai chili", "fresno"],
    category: "produce",
    packageQuantityOz: 1,
    packageCount: 1,
    unitType: "count",
    packageSizeText: "1 pepper",
    basePriceUsd: 0.35,
    ozPerSingleCount: 1,
  },
  {
    key: "tomatoes",
    canonicalName: "Heirloom / Grape / Roma Tomatoes",
    retailTitle: "Heirloom / Sweet Grape Tomatoes (10 oz)",
    keywords: ["heirloom tomatoes", "heirloom tomato", "grape tomatoes", "cherry tomatoes", "roma tomato", "tomato", "tomatoes", "sun-dried tomatoes"],
    category: "produce",
    packageQuantityOz: 10,
    unitType: "weight_oz",
    packageSizeText: "10 oz pack",
    basePriceUsd: 2.89,
    ozPerSingleCount: 4,
  },
  {
    key: "spinach_greens",
    canonicalName: "Baby Spinach / Mixed Greens",
    retailTitle: "Tender Baby Spinach / Salad Greens (5 oz clamshell)",
    keywords: ["spinach", "arugula", "kale", "mixed greens", "spring mix", "romaine", "lettuce", "bok choy", "cabbage", "coleslaw"],
    category: "produce",
    packageQuantityOz: 5,
    unitType: "weight_oz",
    packageSizeText: "5 oz tub",
    basePriceUsd: 2.69,
    ozPerSingleCount: 5,
  },
  {
    key: "asparagus_brussels",
    canonicalName: "Asparagus / Brussels Sprouts",
    retailTitle: "Fresh Brussels Sprouts / Asparagus (12 oz)",
    keywords: ["asparagus", "brussels sprouts", "cauliflower", "eggplant"],
    category: "produce",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz bunch/bag",
    basePriceUsd: 3.29,
  },
  {
    key: "mushrooms",
    canonicalName: "Cremini / Button Mushrooms",
    retailTitle: "Sliced Baby Bella / Cremini Mushrooms (8 oz)",
    keywords: ["mushroom", "mushrooms", "cremini", "button mushrooms", "portobello", "shiitake"],
    category: "produce",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz pack",
    basePriceUsd: 2.49,
  },
  {
    key: "onion_shallot",
    canonicalName: "Yellow / Red Onion or Shallot",
    retailTitle: "Yellow / Red Onion or Shallot (1 each)",
    keywords: ["yellow onion", "red onion", "white onion", "onion", "shallot", "shallots"],
    category: "produce",
    openPricesCategoryTag: "en:onions",
    packageQuantityOz: 8,
    packageCount: 1,
    unitType: "count",
    packageSizeText: "1 medium bulb",
    basePriceUsd: 0.89,
    ozPerSingleCount: 8,
  },
  {
    key: "scallions",
    canonicalName: "Scallions / Green Onions",
    retailTitle: "Fresh Green Onions / Scallions (1 bunch)",
    keywords: ["scallion", "scallions", "green onion", "green onions", "chives"],
    category: "produce",
    packageQuantityOz: 4,
    packageCount: 6,
    unitType: "count",
    packageSizeText: "1 bunch (~6 stalks)",
    basePriceUsd: 0.99,
    ozPerSingleCount: 0.7,
  },
  {
    key: "garlic",
    canonicalName: "Fresh Garlic",
    retailTitle: "Fresh Garlic Bulb (~10 cloves)",
    keywords: ["garlic", "garlic clove", "garlic cloves", "minced garlic"],
    category: "produce",
    packageQuantityOz: 2,
    packageCount: 10,
    unitType: "count",
    packageSizeText: "1 bulb (~10 cloves)",
    basePriceUsd: 0.79,
    ozPerSingleCount: 0.2,
  },
  {
    key: "ginger",
    canonicalName: "Fresh Ginger Root",
    retailTitle: "Fresh Ginger Root (3 oz piece)",
    keywords: ["ginger", "fresh ginger", "minced ginger", "ginger root"],
    category: "produce",
    packageQuantityOz: 3,
    unitType: "weight_oz",
    packageSizeText: "3 oz piece",
    basePriceUsd: 0.99,
    ozPerSingleCount: 1,
  },
  {
    key: "citrus",
    canonicalName: "Fresh Lemon / Lime",
    retailTitle: "Fresh Lemon or Lime (1 ct)",
    keywords: ["lemon", "lime", "orange"],
    category: "produce",
    packageQuantityOz: 3,
    packageCount: 1,
    unitType: "count",
    packageSizeText: "1 fruit",
    basePriceUsd: 0.69,
    ozPerSingleCount: 3,
  },
  {
    key: "fresh_herbs",
    canonicalName: "Fresh Herbs (Cilantro / Parsley / Dill / Thyme / Basil)",
    retailTitle: "Fresh Herb Bunch / Clamshell (0.75 oz)",
    keywords: ["cilantro", "parsley", "basil", "rosemary", "thyme", "dill", "mint", "oregano", "sage", "fresh herbs"],
    category: "produce",
    packageQuantityOz: 0.75,
    unitType: "weight_oz",
    packageSizeText: "0.75 oz bunch/pack",
    basePriceUsd: 1.69,
    ozPerSingleCount: 0.5,
  },
  {
    key: "avocado_cucumber_corn",
    canonicalName: "Avocado / Cucumber / Corn",
    retailTitle: "Fresh Hass Avocado / Cucumber (1 ct)",
    keywords: ["avocado", "cucumber", "persian cucumber", "corn", "sweet corn", "apple", "pear", "peach"],
    category: "produce",
    packageQuantityOz: 6,
    packageCount: 1,
    unitType: "count",
    packageSizeText: "1 count",
    basePriceUsd: 1.29,
    ozPerSingleCount: 6,
  },

  // GRAINS, PASTA & BAKERY
  {
    key: "rice",
    canonicalName: "Jasmine / Basmati / White Rice",
    retailTitle: "Jasmine / Long-Grain Rice (32 oz bag)",
    keywords: ["jasmine rice", "basmati rice", "white rice", "brown rice", "sushi rice", "arborio rice", "rice"],
    category: "grains",
    openPricesCategoryTag: "en:rice",
    packageQuantityOz: 32,
    unitType: "weight_oz",
    packageSizeText: "2 lb bag (32 oz)",
    basePriceUsd: 3.49,
  },
  {
    key: "couscous_quinoa",
    canonicalName: "Pearl Pasta / Couscous / Ancient Grains",
    retailTitle: "Israeli Pearl Pasta / Couscous / Farro (8.8 oz box)",
    keywords: ["pearl pasta", "couscous", "pearled couscous", "quinoa", "farro", "bulgur", "orzo", "polenta", "grits", "grain blend", "ancient grains"],
    category: "grains",
    packageQuantityOz: 8.8,
    unitType: "weight_oz",
    packageSizeText: "8.8 oz box",
    basePriceUsd: 2.89,
  },
  {
    key: "pasta_noodles",
    canonicalName: "Artisan Pasta / Noodles",
    retailTitle: "Semolina Pasta / Ramen / Udon Noodles (16 oz)",
    keywords: ["pasta", "spaghetti", "penne", "rigatoni", "fettuccine", "linguine", "cavatappi", "macaroni", "noodles", "ramen", "udon", "lo mein", "rice noodles"],
    category: "grains",
    openPricesCategoryTag: "en:pastas",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "16 oz box",
    basePriceUsd: 1.79,
  },
  {
    key: "fresh_pasta_gnocchi",
    canonicalName: "Fresh Ravioli / Tortellini / Gnocchi",
    retailTitle: "Refrigerated Ravioli / Tortellini / Gnocchi (9 oz)",
    keywords: ["ravioli", "tortellini", "tortelloni", "gnocchi"],
    category: "grains",
    packageQuantityOz: 9,
    unitType: "weight_oz",
    packageSizeText: "9 oz pack",
    basePriceUsd: 3.79,
  },
  {
    key: "tortillas_flatbread",
    canonicalName: "Flour / Corn Tortillas or Flatbreads",
    retailTitle: "Soft Flour Tortillas / Naan Flatbreads (8 ct)",
    keywords: ["tortilla", "tortillas", "flour tortillas", "corn tortillas", "flatbread", "flatbreads", "naan", "pita"],
    category: "bakery",
    packageQuantityOz: 8,
    packageCount: 8,
    unitType: "count",
    packageSizeText: "8 count pack",
    basePriceUsd: 2.79,
  },
  {
    key: "buns_bread",
    canonicalName: "Brioche Buns / Ciabatta / Sourdough",
    retailTitle: "Artisan Brioche Buns / Ciabatta Rolls (4 ct)",
    keywords: ["brioche", "bun", "buns", "potato bun", "ciabatta", "baguette", "sourdough", "bread", "rolls"],
    category: "bakery",
    packageQuantityOz: 4,
    packageCount: 4,
    unitType: "count",
    packageSizeText: "4 count pack",
    basePriceUsd: 3.69,
  },
  {
    key: "panko_breadcrumbs",
    canonicalName: "Panko Breadcrumbs",
    retailTitle: "Japanese Style Panko Breadcrumbs (8 oz)",
    keywords: ["panko", "breadcrumbs", "bread crumbs", "crispy onions", "wonton strips"],
    category: "pantry",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz canister",
    basePriceUsd: 2.29,
  },

  // DAIRY & CHEESE
  {
    key: "parmesan_cheese",
    canonicalName: "Grated / Shredded Parmesan Cheese",
    retailTitle: "Aged Shredded Parmesan Cheese (5 oz tub)",
    keywords: ["parmesan", "pecorino", "grana padano", "asiago"],
    category: "dairy",
    packageQuantityOz: 5,
    unitType: "weight_oz",
    packageSizeText: "5 oz tub",
    basePriceUsd: 3.99,
  },
  {
    key: "shredded_cheese",
    canonicalName: "Shredded Cheddar / Mozzarella / Monterey Jack",
    retailTitle: "Shredded Cheese — Cheddar / Mozzarella / Mexican Blend (8 oz)",
    keywords: ["mozzarella", "cheddar", "monterey jack", "pepper jack", "mexican cheese", "gouda", "swiss cheese", "gruyere", "fontina", "provolone", "white cheddar", "cheese"],
    category: "dairy",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz bag",
    basePriceUsd: 2.79,
  },
  {
    key: "feta_goat_cheese",
    canonicalName: "Crumbled Feta / Goat Cheese / Cotija",
    retailTitle: "Crumbled Feta / Goat Cheese / Cotija (4 oz)",
    keywords: ["feta", "goat cheese", "cotija", "queso fresco", "ricotta", "burrata", "fresh mozzarella"],
    category: "dairy",
    packageQuantityOz: 4,
    unitType: "weight_oz",
    packageSizeText: "4 oz tub",
    basePriceUsd: 3.69,
  },
  {
    key: "cream_cheese_mascarpone",
    canonicalName: "Cream Cheese / Mascarpone",
    retailTitle: "Original Cream Cheese Block (8 oz)",
    keywords: ["cream cheese", "mascarpone", "neufchatel"],
    category: "dairy",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz block",
    basePriceUsd: 2.49,
  },
  {
    key: "sour_cream_yogurt",
    canonicalName: "Tzatziki / Sour Cream / Greek Yogurt",
    retailTitle: "Tzatziki Dip / Cultured Sour Cream / Greek Yogurt (8 oz)",
    keywords: ["tzatziki", "sour cream", "crema", "mexican crema", "greek yogurt", "yogurt", "crème fraîche", "creme fraiche"],
    category: "dairy",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz tub",
    basePriceUsd: 2.49,
  },
  {
    key: "pesto_sauce",
    canonicalName: "Basil Pesto Sauce",
    retailTitle: "Genovese Basil Pesto (6.7 oz jar)",
    keywords: ["pesto", "basil pesto", "kale pesto", "sun-dried tomato pesto"],
    category: "sauce_spice",
    packageQuantityOz: 6.7,
    unitType: "weight_oz",
    packageSizeText: "6.7 oz jar",
    basePriceUsd: 3.79,
  },
  {
    key: "heavy_cream_milk",
    canonicalName: "Heavy Whipping Cream / Coconut Milk",
    retailTitle: "Heavy Whipping Cream / Coconut Milk (13.5–16 fl oz)",
    keywords: ["heavy cream", "whipping cream", "half and half", "coconut milk", "milk", "buttermilk"],
    category: "dairy",
    packageQuantityOz: 14,
    unitType: "fluid_oz",
    packageSizeText: "14 fl oz carton/can",
    basePriceUsd: 2.89,
  },
  {
    key: "butter",
    canonicalName: "Unsalted Butter",
    retailTitle: "Sweet Cream Unsalted Butter (16 oz / 4 sticks)",
    keywords: ["butter", "garlic herb butter"],
    category: "dairy",
    packageQuantityOz: 16,
    unitType: "weight_oz",
    packageSizeText: "16 oz (4 sticks)",
    basePriceUsd: 4.49,
    isPantryStaple: true,
  },

  // SAUCES, CONDIMENTS, BROTHS & SPICES
  {
    key: "stock_concentrate",
    canonicalName: "Chicken / Beef / Veggie Stock Concentrate",
    retailTitle: "Culinary Broth / Better Than Bouillon / Stock (32 oz carton)",
    keywords: ["stock concentrate", "chicken stock", "beef stock", "veggie stock", "vegetable stock", "seafood stock", "broth", "demi-glace", "bouillon"],
    category: "sauce_spice",
    packageQuantityOz: 8, // 8 concentrate servings / cups per carton
    packageCount: 8,
    unitType: "count",
    packageSizeText: "32 oz carton (~8 recipe portions)",
    basePriceUsd: 2.49,
  },
  {
    key: "tomato_sauce_paste",
    canonicalName: "Marinara / Crushed Tomatoes / Tomato Paste",
    retailTitle: "Tomato Paste / Crushed Tomatoes (6–15 oz can)",
    keywords: ["tomato paste", "marinara", "crushed tomatoes", "diced tomatoes", "tomato sauce", "salsa", "enchilada sauce"],
    category: "sauce_spice",
    packageQuantityOz: 12,
    unitType: "weight_oz",
    packageSizeText: "12 oz can/jar",
    basePriceUsd: 1.69,
  },
  {
    key: "asian_sauce",
    canonicalName: "Soy / Teriyaki / Hoisin / Sweet Chili / Sesame Sauce",
    retailTitle: "Soy / Hoisin / Teriyaki / Sweet Thai Chili Sauce (12 fl oz)",
    keywords: ["soy sauce", "tamari", "ponzu", "hoisin", "teriyaki", "sweet thai chili", "sweet chili", "sambal", "sriracha", "gochujang", "oyster sauce", "fish sauce", "sesame oil", "chili crisp", "sweet soy glaze", "bulgogi"],
    category: "sauce_spice",
    packageQuantityOz: 12,
    unitType: "fluid_oz",
    packageSizeText: "12 fl oz bottle",
    basePriceUsd: 3.49,
    isPantryStaple: true,
  },
  {
    key: "mayo_mustard_vinegar",
    canonicalName: "Mayonnaise / Dijon Mustard / Vinegar / Glaze",
    retailTitle: "Dijon Mustard / Mayo / Balsamic Vinegar (12 oz)",
    keywords: ["mayonnaise", "mayo", "dijon", "mustard", "whole grain mustard", "honey mustard", "balsamic", "balsamic glaze", "white wine vinegar", "red wine vinegar", "rice vinegar", "apple cider vinegar", "hot sauce", "buffalo sauce", "bbq sauce", "ranch", "pesto", "fig jam", "apricot jam", "honey", "maple syrup"],
    category: "sauce_spice",
    packageQuantityOz: 12,
    unitType: "fluid_oz",
    packageSizeText: "12 oz jar/bottle",
    basePriceUsd: 3.29,
    isPantryStaple: true,
  },
  {
    key: "nuts_seeds",
    canonicalName: "Sliced Almonds / Pepitas / Peanuts / Sesame Seeds",
    retailTitle: "Sliced Almonds / Roasted Pepitas / Peanuts (5 oz bag)",
    keywords: ["almonds", "walnuts", "pecans", "pine nuts", "peanuts", "cashews", "pepitas", "pumpkin seeds", "sesame seeds", "cranberries", "raisins", "olives", "capers"],
    category: "pantry",
    packageQuantityOz: 5,
    unitType: "weight_oz",
    packageSizeText: "5 oz bag/jar",
    basePriceUsd: 3.49,
  },
  {
    key: "spice_blend",
    canonicalName: "Culinary Spice Blend / Seasoning",
    retailTitle: "Spice Blend Jar (Tuscan / Taco / Cajun / Garlic Herb, 2 oz)",
    keywords: [
      "spice blend", "tuscan heat", "fry seasoning", "southwest spice", "taco seasoning",
      "blackening spice", "cajun", "italian seasoning", "za'atar", "curry powder", "garam masala",
      "cumin", "paprika", "smoked paprika", "chili powder", "garlic powder", "onion powder",
      "red pepper flakes", "chili flakes", "turmeric", "coriander", "cinnamon", "seasoning", "furikake", "everything bagel"
    ],
    category: "sauce_spice",
    packageQuantityOz: 2.2,
    unitType: "weight_oz",
    packageSizeText: "2.2 oz spice jar (~18 tbsp)",
    basePriceUsd: 2.99,
    isPantryStaple: true,
  },
  {
    key: "cooking_oil_flour",
    canonicalName: "Olive Oil / Cooking Oil / Flour / Cornstarch",
    retailTitle: "Extra Virgin Olive Oil / Pantry Staple (16 oz)",
    keywords: ["olive oil", "vegetable oil", "canola oil", "cooking oil", "flour", "cornstarch", "sugar", "brown sugar"],
    category: "pantry",
    packageQuantityOz: 16,
    unitType: "fluid_oz",
    packageSizeText: "16 oz bottle/bag",
    basePriceUsd: 4.99,
    isPantryStaple: true,
  },
];

// Match an extracted ingredient name to the closest catalog reference item
export function matchCatalogItem(ingredientName: string): CatalogItem {
  const lower = ingredientName.toLowerCase().trim();

  // Exact or longest substring keyword match
  let bestMatch: CatalogItem | null = null;
  let bestKeywordLen = 0;

  for (const item of GROCERY_CATALOG) {
    for (const kw of item.keywords) {
      if (lower.includes(kw) && kw.length > bestKeywordLen) {
        bestMatch = item;
        bestKeywordLen = kw.length;
      }
    }
  }

  if (bestMatch) return bestMatch;

  // Token overlap fallback
  const tokens = lower.split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  let bestOverlap = 0;
  for (const item of GROCERY_CATALOG) {
    const hay = `${item.canonicalName} ${item.keywords.join(" ")}`.toLowerCase();
    const overlap = tokens.filter((t) => hay.includes(t)).length;
    if (overlap > bestOverlap) {
      bestOverlap = overlap;
      bestMatch = item;
    }
  }

  if (bestMatch) return bestMatch;

  // Safe generic produce/grocery fallback
  return {
    key: "generic_grocery_item",
    canonicalName: ingredientName,
    retailTitle: `${ingredientName} (Standard Grocery Pack)`,
    keywords: [],
    category: "produce",
    packageQuantityOz: 8,
    unitType: "weight_oz",
    packageSizeText: "8 oz package",
    basePriceUsd: 2.79,
    ozPerSingleCount: 4,
  };
}

// Convert culinary recipe quantity + unit into ounces or item count so we can compute exact package fraction!
export function computePortionFraction(
  quantity: number,
  unit: string,
  catalogItem: CatalogItem
): { portionFractionUsed: number; packagesNeeded: number } {
  const qty = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  const u = unit.toLowerCase().trim().replace(/\.$/, "");

  // Handle count-based catalog items (garlic cloves, eggs, tortillas, lemons, stock concentrates, etc.)
  if (catalogItem.unitType === "count") {
    const packCount = catalogItem.packageCount || 1;
    // If recipe specified ounces/grams for a count item (e.g., 4 oz onion when onion is 8 oz each)
    if (["oz", "ounce", "ounces"].includes(u) && catalogItem.ozPerSingleCount) {
      const countUsed = qty / catalogItem.ozPerSingleCount;
      const frac = Math.max(0.05, countUsed / packCount);
      return { portionFractionUsed: frac, packagesNeeded: Math.max(1, Math.ceil(frac - 0.02)) };
    }
    if (["lb", "lbs", "pound", "pounds"].includes(u) && catalogItem.ozPerSingleCount) {
      const countUsed = (qty * 16) / catalogItem.ozPerSingleCount;
      const frac = Math.max(0.05, countUsed / packCount);
      return { portionFractionUsed: frac, packagesNeeded: Math.max(1, Math.ceil(frac - 0.02)) };
    }
    if (["tbsp", "tablespoon", "tablespoons", "tsp", "teaspoon", "teaspoons"].includes(u)) {
      const frac = u.startsWith("tbsp") || u.startsWith("table") ? (qty * 0.25) / packCount : (qty * 0.1) / packCount;
      return { portionFractionUsed: Math.max(0.05, frac), packagesNeeded: 1 };
    }
    const frac = Math.max(0.05, qty / packCount);
    return {
      portionFractionUsed: frac,
      packagesNeeded: Math.max(1, Math.ceil(frac - 0.02)),
    };
  }

  // Convert recipe quantity + unit into ounces (weight or fluid oz)
  let recipeOz = qty;
  if (["oz", "ounce", "ounces", "fl oz"].includes(u)) {
    recipeOz = qty;
  } else if (["lb", "lbs", "pound", "pounds"].includes(u)) {
    recipeOz = qty * 16;
  } else if (["g", "gram", "grams"].includes(u)) {
    recipeOz = qty / 28.3495;
  } else if (["kg", "kilogram", "kilograms"].includes(u)) {
    recipeOz = (qty * 1000) / 28.3495;
  } else if (["ml", "milliliter", "milliliters"].includes(u)) {
    recipeOz = qty / 29.5735;
  } else if (["cup", "cups"].includes(u)) {
    // Dry rice/grains/cheese/chopped veg ~5-6 oz per cup; liquid ~8 fl oz; leafy/panko ~2.5 oz
    if (catalogItem.unitType === "fluid_oz") recipeOz = qty * 8;
    else if (catalogItem.key === "panko_breadcrumbs" || catalogItem.key === "spinach_greens") recipeOz = qty * 2.5;
    else if (catalogItem.category === "dairy") recipeOz = qty * 4;
    else recipeOz = qty * 6;
  } else if (["tbsp", "tablespoon", "tablespoons"].includes(u)) {
    recipeOz = catalogItem.category === "sauce_spice" && catalogItem.key === "spice_blend" ? qty * 0.3 : qty * 0.5;
  } else if (["tsp", "teaspoon", "teaspoons"].includes(u)) {
    recipeOz = catalogItem.key === "spice_blend" ? qty * 0.1 : qty * 0.17;
  } else if (["clove", "cloves"].includes(u)) {
    recipeOz = qty * 0.2;
  } else if (["can", "cans", "box", "pack", "package", "bunch", "bag"].includes(u)) {
    // Guard against Vision LLMs outputting "15 can" when they mean a single "15 oz can"
    recipeOz = qty >= 6 ? qty : qty * catalogItem.packageQuantityOz;
  } else if (["slice", "slices"].includes(u)) {
    recipeOz = qty * (catalogItem.ozPerSingleCount || 1);
  } else if (["unit", "units", "piece", "pieces", "each", "ct", "count", "fillet", "fillets", "breast", "breasts", "chop", "chops", ""].includes(u)) {
    // Meal kits often say "1 unit Zucchini" or "2 unit Chicken Breasts" or "1 thumb Ginger"
    recipeOz = qty * (catalogItem.ozPerSingleCount || Math.min(6, catalogItem.packageQuantityOz * 0.5));
  } else {
    recipeOz = qty * (catalogItem.ozPerSingleCount || 4);
  }

  const rawFraction = recipeOz / Math.max(0.5, catalogItem.packageQuantityOz);
  const clampedFraction = Math.max(0.04, rawFraction);
  const packagesNeeded = Math.max(1, Math.ceil(clampedFraction - 0.03));

  return {
    portionFractionUsed: Number(clampedFraction.toFixed(3)),
    packagesNeeded,
  };
}
