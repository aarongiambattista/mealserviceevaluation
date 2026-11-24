import { GROCERY_CATALOG, matchCatalogItem } from "./grocery-catalog";
import {
  AiProviderPreference,
  ApiKeysOverride,
  DEFAULT_GEMINI_API_KEY,
  ExtractedIngredient,
  ExtractedMeal,
  IngredientCategory,
  MealServiceName,
} from "./types";

const UNICODE_FRACTIONS: Record<string, string> = {
  "½": "0.5",
  "⅓": "0.333",
  "⅔": "0.667",
  "¼": "0.25",
  "¾": "0.75",
  "⅛": "0.125",
  "⅜": "0.375",
  "⅝": "0.625",
  "⅞": "0.875",
};

const KNOWN_UNITS = new Set([
  "oz",
  "ounce",
  "ounces",
  "fl oz",
  "lb",
  "lbs",
  "pound",
  "pounds",
  "g",
  "gram",
  "grams",
  "kg",
  "ml",
  "cup",
  "cups",
  "tbsp",
  "tablespoon",
  "tablespoons",
  "tsp",
  "teaspoon",
  "teaspoons",
  "clove",
  "cloves",
  "unit",
  "units",
  "piece",
  "pieces",
  "each",
  "ct",
  "count",
  "can",
  "cans",
  "box",
  "pack",
  "package",
  "bunch",
  "bunches",
  "bag",
  "slice",
  "slices",
  "thumb",
  "stalk",
  "stalks",
  "sprig",
  "sprigs",
  "fillet",
  "fillets",
  "breast",
  "breasts",
  "chop",
  "chops",
  "bulb",
]);

const NOISE_PATTERNS = [
  /\b\d+\s*(min|mins|minute|minutes)\b/i,
  /\b\d+\s*(cal|kcal|calories)\b/i,
  /\b\d+g\s*(protein|carbs|fat|fiber)\b/i,
  /^(prep\s*&?\s*cook|prep time|cook time|total time|calories|nutrition|allergens|utensils|instructions|steps|not included in your delivery|produced in a facility|wash and dry)/i,
  /^(contains|tags|level|easy|medium|hard|hall of fame|customer fave|calorie smart|protein smart|fast & fresh)/i,
  /\b(glp[-\s]*[1li]?|suppor[t1li]|20\s*min\s*or\s*less|gluten[-\s]free|gluten[-\s]fres|high\s*fiber|high\s*protein|sodium\s*smart|low\s*added\s*sugar|kid\s*friendly|easy\s*prep|in\s*your\s*box|inyour\s*box|inyourbox)\b/i,
  /^(new|veggie|veggle|vegan|quick|spicy|keto|paleo|mediterranean|pescatarian)(\s+(new|veggie|veggle|high|fiber|protein|low|added|sugar|quick|sodium|smart|kid|friendly|easy|prep))*$/i,
  /^balances\s+protein\s+and\s+(?:fiber|tiber)/i,
  /^(salt|kosher salt|black pepper|salt & pepper|salt and pepper|water|ice)\s*$/i,
];

export function detectServiceFromText(text: string): MealServiceName | undefined {
  const lower = text.toLowerCase();
  if (
    lower.includes("hellofresh") ||
    lower.includes("hello fresh") ||
    lower.includes("fry seasoning") ||
    lower.includes("tuscan heat spice") ||
    lower.includes("southwest spice blend")
  ) {
    return "HelloFresh";
  }
  if (
    lower.includes("blue apron") ||
    lower.includes("blueapron") ||
    lower.includes("weeknight hero") ||
    lower.includes("glp-1 support") ||
    lower.includes("in your box")
  ) {
    return "Blue Apron";
  }
  if (lower.includes("home chef") || lower.includes("homechef") || lower.includes("oven-ready")) {
    return "Home Chef";
  }
  if (lower.includes("dinnerly")) {
    return "Dinnerly";
  }
  if (lower.includes("everyplate") || lower.includes("every plate")) {
    return "EveryPlate";
  }
  if (lower.includes("marley spoon") || lower.includes("marleyspoon")) {
    return "Marley Spoon";
  }
  if (lower.includes("factor") || lower.includes("factor75") || lower.includes("factor_")) {
    return "Factor";
  }
  if (lower.includes("sunbasket") || lower.includes("sun basket")) {
    return "Sunbasket";
  }
  if (lower.includes("gobble")) {
    return "Gobble";
  }
  if (lower.includes("hungryroot")) {
    return "Hungryroot";
  }
  return undefined;
}

function normalizeFractions(input: string): string {
  let out = input;
  for (const [glyph, dec] of Object.entries(UNICODE_FRACTIONS)) {
    out = out.replace(new RegExp(`(\\d+)\\s*${glyph}`, "g"), (_, whole) =>
      String(Number(whole) + Number(dec))
    );
    out = out.replace(new RegExp(glyph, "g"), dec);
  }
  out = out.replace(/(\d+)\s+(\d+)\/(\d+)/g, (_, whole, num, den) => {
    const d = Number(den);
    return d > 0 ? String(Number(whole) + Number(num) / d) : whole;
  });
  out = out.replace(/\b(\d+)\/(\d+)\b/g, (full, num, den) => {
    const n = Number(num);
    const d = Number(den);
    if (d > 0 && d <= 16 && n <= 32) {
      return String(Number((n / d).toFixed(3)));
    }
    return full;
  });
  return out;
}

function cleanIngredientName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\b(contains:?.*$)/i, "")
    .replace(/^[-•*·|\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fixCommonOcrTypos(text: string): string {
  return text
    .replace(/\bIranian-Inspived\b/gi, "Iranian-Inspired")
    .replace(/\bHelrlcom\b/gi, "Heirloom")
    .replace(/\blfoom\b/gi, "Heirloom")
    .replace(/\bChickpees\b/gi, "Chickpeas")
    .replace(/\bPeaPastaPamesan\b/gi, "Pearl Pasta & Parmesan")
    .replace(/\s+\.\.\.$/, "")
    .trim();
}

function parseQtyUnitPrefix(line: string): {
  quantity: number;
  unit: string;
  rest: string;
} | null {
  const norm = normalizeFractions(line.replace(/^[-•*·|\s]+/, "").trim());
  const m = norm.match(
    /^(\d+(?:\.\d+)?)\s*(fl\s+oz|[a-zA-Z]+)?(?:\s+of)?(?:\s+(.*))?$/
  );
  if (!m) return null;

  const qty = parseFloat(m[1]);
  if (!Number.isFinite(qty) || qty <= 0 || qty > 2000) return null;

  const maybeUnitRaw = (m[2] || "").toLowerCase().replace(/\.$/, "").replace(/\s+/g, " ");
  const restAfterUnit = (m[3] || "").trim();

  if (maybeUnitRaw && KNOWN_UNITS.has(maybeUnitRaw)) {
    return {
      quantity: qty,
      unit: maybeUnitRaw,
      rest: restAfterUnit,
    };
  }

  const combinedRest = [m[2], m[3]].filter(Boolean).join(" ").trim();
  return {
    quantity: qty,
    unit: "unit",
    rest: combinedRest,
  };
}

// Decompose a dish title + subtitle into standard meal-kit portioned ingredients when only a menu card is provided!
export function inferIngredientsFromDishDescription(
  fullText: string,
  targetServings: number
): ExtractedIngredient[] {
  const lower = fullText.toLowerCase();
  const scale = Math.max(1, targetServings) / 2;
  const inferred: ExtractedIngredient[] = [];
  const addedKeys = new Set<string>();

  const pushItem = (
    key: string,
    name: string,
    qtyForTwo: number,
    unit: string,
    category: IngredientCategory
  ) => {
    if (addedKeys.has(key)) return;
    addedKeys.add(key);
    const scaledQty = Number((qtyForTwo * scale).toFixed(2));
    inferred.push({
      id: `inf-${inferred.length + 1}-${key}`,
      rawText: `${scaledQty} ${unit} ${name} (estimated for ${targetServings} servings)`,
      name,
      quantity: scaledQty,
      unit,
      category,
      inferredFromTitle: true,
    });
  };

  // 1. Primary & Secondary Proteins (can have both Pork Sausage AND White Beans!)
  if (lower.includes("salmon") || lower.includes("trout") || lower.includes("steelhead")) {
    pushItem("salmon", "Atlantic Salmon Fillets", 10, "oz", "protein");
  } else if (lower.includes("shrimp") || lower.includes("prawn")) {
    pushItem("shrimp", "Peeled & Deveined Shrimp", 10, "oz", "protein");
  } else if (
    lower.includes("tilapia") ||
    lower.includes("cod") ||
    lower.includes("barramundi") ||
    lower.includes("mahi") ||
    lower.includes("fish")
  ) {
    pushItem("white_fish", "White Fish Fillets", 10, "oz", "protein");
  } else if (
    lower.includes("steak") ||
    lower.includes("sirloin") ||
    lower.includes("bavette") ||
    lower.includes("ribeye") ||
    lower.includes("tenderloin")
  ) {
    pushItem("steak_sirloin", "Sirloin / Bavette Steak", 10, "oz", "protein");
  } else if (
    lower.includes("meatball") ||
    lower.includes("meatloaf") ||
    lower.includes("burger") ||
    lower.includes("beef")
  ) {
    pushItem("ground_beef", "Lean Ground Beef", 10, "oz", "protein");
    if (lower.includes("meatball") || lower.includes("meatloaf")) {
      pushItem("panko_breadcrumbs", "Panko Breadcrumbs", 0.5, "cup", "pantry");
    }
  } else if (
    lower.includes("pork chop") ||
    lower.includes("pork cutlet") ||
    lower.includes("pork tenderloin") ||
    lower.includes("pork loin")
  ) {
    pushItem("pork_chops", "Boneless Pork Chops", 10, "oz", "protein");
  } else if (lower.includes("sausage") || lower.includes("chorizo") || lower.includes("pork")) {
    pushItem("ground_pork", "Italian Pork Sausage", 10, "oz", "protein");
  } else if (lower.includes("chicken thigh")) {
    pushItem("chicken_thigh", "Boneless Chicken Thighs", 10, "oz", "protein");
  } else if (lower.includes("chicken")) {
    pushItem("chicken_breast", "Boneless Skinless Chicken Breast", 10, "oz", "protein");
  } else if (lower.includes("turkey")) {
    pushItem("ground_turkey", "Lean Ground Turkey", 10, "oz", "protein");
  } else if (lower.includes("tofu") || lower.includes("tempeh")) {
    pushItem("tofu", "Extra Firm Tofu", 14, "oz", "protein");
  }

  // Beans / Legumes (also include alongside sausage/stews when mentioned!)
  if (
    lower.includes("chickpea") ||
    lower.includes("white bean") ||
    lower.includes("cannellini") ||
    lower.includes("black bean") ||
    lower.includes("kidney bean") ||
    lower.includes("lentil")
  ) {
    const beanLabel = lower.includes("chickpea")
      ? "Chickpeas"
      : lower.includes("white bean") || lower.includes("cannellini")
      ? "Cannellini White Beans"
      : "Black Beans / Lentils";
    pushItem("chickpeas_beans", beanLabel, 1, "can", "protein");
  }

  if (lower.includes("bacon") || lower.includes("prosciutto")) {
    pushItem("bacon", "Smoked Bacon", 4, "oz", "protein");
  }

  // 2. Starch / Grains / Pasta
  if (
    lower.includes("ravioli") ||
    lower.includes("tortellini") ||
    lower.includes("tortelloni") ||
    lower.includes("gnocchi")
  ) {
    pushItem("fresh_pasta_gnocchi", "Fresh Ravioli / Gnocchi", 9, "oz", "grains");
  } else if (
    lower.includes("pearl pasta") ||
    lower.includes("couscous") ||
    lower.includes("quinoa") ||
    lower.includes("farro") ||
    lower.includes("orzo") ||
    lower.includes("bulgur") ||
    lower.includes("grain bowl") ||
    lower.includes("grain")
  ) {
    const grainLabel = lower.includes("pearl pasta")
      ? "Pearl Pasta (Israeli Couscous)"
      : lower.includes("grain")
      ? "Farro / Ancient Grain Blend"
      : "Pearled Couscous / Quinoa";
    pushItem("couscous_quinoa", grainLabel, 5.5, "oz", "grains");
  } else if (
    lower.includes("pasta") ||
    lower.includes("spaghetti") ||
    lower.includes("penne") ||
    lower.includes("rigatoni") ||
    lower.includes("linguine") ||
    lower.includes("cavatappi") ||
    lower.includes("fettuccine") ||
    lower.includes("noodle") ||
    lower.includes("ramen") ||
    lower.includes("udon")
  ) {
    const pastaName = lower.includes("linguine") ? "Linguine Pasta" : "Artisan Pasta";
    pushItem("pasta_noodles", pastaName, 6, "oz", "grains");
  } else if (
    lower.includes("basmati") ||
    lower.includes("jasmine") ||
    lower.includes("rice") ||
    lower.includes("risotto") ||
    lower.includes("bibimbap") ||
    lower.includes("bowl")
  ) {
    const riceName = lower.includes("basmati")
      ? "Basmati Rice"
      : lower.includes("jasmine")
      ? "Jasmine Rice"
      : "Long-Grain White Rice";
    pushItem("rice", riceName, 6, "oz", "grains");
  }

  if (
    lower.includes("taco") ||
    lower.includes("quesadilla") ||
    lower.includes("enchilada") ||
    lower.includes("fajita") ||
    lower.includes("flatbread") ||
    lower.includes("naan") ||
    lower.includes("pita") ||
    lower.includes("tostada")
  ) {
    pushItem("tortillas_flatbread", "Tortillas / Flatbreads", 6, "unit", "bakery");
  } else if (
    lower.includes("burger") ||
    lower.includes("sandwich") ||
    lower.includes("brioche") ||
    lower.includes("ciabatta") ||
    lower.includes("toast")
  ) {
    pushItem("buns_bread", "Artisan Brioche Buns / Rolls", 2, "unit", "bakery");
  }

  if (lower.includes("sweet potato")) {
    pushItem("sweet_potato", "Sweet Potatoes", 12, "oz", "produce");
  } else if (
    lower.includes("potato") ||
    lower.includes("wedges") ||
    lower.includes("fries") ||
    lower.includes("mashed")
  ) {
    pushItem("potatoes", "Yukon Gold Potatoes", 12, "oz", "produce");
  }

  // 3. Vegetables & Produce
  if (lower.includes("butternut squash")) {
    pushItem("zucchini", "Cubed Butternut Squash", 10, "oz", "produce");
  } else if (lower.includes("zucchini") || lower.includes("squash")) {
    pushItem("zucchini", "Fresh Zucchini", 8, "oz", "produce");
  }

  if (lower.includes("broccoli") || lower.includes("broccolini")) {
    pushItem("broccoli", "Broccoli Florets", 8, "oz", "produce");
  }
  if (lower.includes("green bean") || lower.includes("snap pea") || lower.includes("snow pea")) {
    pushItem("green_beans", "Trimmed Green Beans", 6, "oz", "produce");
  }
  if (lower.includes("carrot")) {
    pushItem("carrots", "Carrots", 8, "oz", "produce");
  }
  if (lower.includes("bell pepper") || lower.includes("poblano") || lower.includes("fajita")) {
    pushItem("bell_pepper", "Bell Pepper", 1, "unit", "produce");
  }
  if (
    lower.includes("tomato") ||
    lower.includes("pico") ||
    lower.includes("bruschetta") ||
    lower.includes("greek")
  ) {
    pushItem("tomatoes", "Heirloom / Grape Tomatoes", 6, "oz", "produce");
  }
  if (
    lower.includes("kale") ||
    lower.includes("spinach") ||
    lower.includes("arugula") ||
    lower.includes("salad") ||
    lower.includes("slaw") ||
    lower.includes("cabbage") ||
    lower.includes("bok choy")
  ) {
    const greenLabel = lower.includes("kale") ? "Tuscan Kale" : "Baby Spinach / Greens";
    pushItem("spinach_greens", greenLabel, 4, "oz", "produce");
  }
  if (
    lower.includes("asparagus") ||
    lower.includes("brussels") ||
    lower.includes("cauliflower")
  ) {
    pushItem("asparagus_brussels", "Asparagus / Brussels Sprouts", 8, "oz", "produce");
  }
  if (lower.includes("mushroom")) {
    pushItem("mushrooms", "Cremini Mushrooms", 4, "oz", "produce");
  }
  if (lower.includes("avocado") || lower.includes("cucumber") || lower.includes("greek")) {
    pushItem(
      "avocado_cucumber_corn",
      lower.includes("greek") || lower.includes("cucumber") ? "Persian Cucumber" : "Hass Avocado",
      1,
      "unit",
      "produce"
    );
  }

  if (!inferred.some((i) => i.category === "produce")) {
    pushItem("broccoli", "Broccoli Florets", 8, "oz", "produce");
  }
  if (
    !inferred.some(
      (i) =>
        i.category === "grains" ||
        i.category === "bakery" ||
        i.name.toLowerCase().includes("potato")
    )
  ) {
    pushItem("potatoes", "Roasted Potatoes / Grain Base", 10, "oz", "produce");
  }

  // 4. Cheeses, Sauces & Aromatics
  if (lower.includes("pesto")) {
    pushItem("pesto_sauce", "Basil Pesto", 2.5, "oz", "sauce_spice");
  }

  if (
    lower.includes("parmesan") ||
    lower.includes("tuscan") ||
    lower.includes("alfredo") ||
    lower.includes("italian") ||
    lower.includes("pesto")
  ) {
    pushItem("parmesan_cheese", "Shredded Parmesan Cheese", 1.5, "oz", "dairy");
  } else if (
    lower.includes("feta") ||
    lower.includes("goat cheese") ||
    lower.includes("cotija") ||
    lower.includes("mediterranean") ||
    lower.includes("greek")
  ) {
    pushItem("feta_goat_cheese", "Crumbled Feta Cheese", 2, "oz", "dairy");
  } else if (
    lower.includes("cheddar") ||
    lower.includes("mozzarella") ||
    lower.includes("monterey") ||
    lower.includes("quesadilla") ||
    lower.includes("cheesy") ||
    lower.includes("cheese") ||
    lower.includes("burger")
  ) {
    pushItem("shredded_cheese", "Shredded Cheese", 2, "oz", "dairy");
  }

  if (lower.includes("tzatziki")) {
    pushItem("sour_cream_yogurt", "Tzatziki Yogurt Sauce", 4, "oz", "dairy");
  } else if (
    lower.includes("creamy") ||
    lower.includes("cream") ||
    lower.includes("stew") ||
    lower.includes("mashed") ||
    lower.includes("stroganoff") ||
    lower.includes("crema") ||
    lower.includes("taco")
  ) {
    pushItem("sour_cream_yogurt", "Sour Cream / Yogurt Swirl", 2, "tbsp", "dairy");
  }

  if (
    lower.includes("crispy") ||
    lower.includes("crusted") ||
    lower.includes("panko") ||
    lower.includes("breaded")
  ) {
    pushItem("panko_breadcrumbs", "Panko Breadcrumbs", 0.5, "cup", "pantry");
  }

  if (
    lower.includes("firecracker") ||
    lower.includes("teriyaki") ||
    lower.includes("soy") ||
    lower.includes("sesame") ||
    lower.includes("hoisin") ||
    lower.includes("sweet chili") ||
    lower.includes("korean") ||
    lower.includes("stir-fry") ||
    lower.includes("ginger")
  ) {
    pushItem("asian_sauce", "Soy / Sweet Chili / Sesame Glaze", 2, "tbsp", "sauce_spice");
    pushItem("scallions", "Scallions", 2, "unit", "produce");
  } else if (
    lower.includes("honey mustard") ||
    lower.includes("dijon") ||
    lower.includes("balsamic") ||
    lower.includes("bbq") ||
    lower.includes("buffalo") ||
    lower.includes("glaze")
  ) {
    pushItem("mayo_mustard_vinegar", "Signature Sauce / Glaze", 2, "tbsp", "sauce_spice");
  } else if (!lower.includes("pesto")) {
    pushItem("stock_concentrate", "Savory Stock Concentrate", 1, "unit", "sauce_spice");
  }

  if (
    lower.includes("iranian") ||
    lower.includes("curry") ||
    lower.includes("greek") ||
    lower.includes("spiced")
  ) {
    pushItem("spice_blend", "Culinary Spice Blend", 1, "tbsp", "sauce_spice");
  }

  if (
    lower.includes("lemon") ||
    lower.includes("lime") ||
    lower.includes("citrus") ||
    lower.includes("taco") ||
    lower.includes("piccata")
  ) {
    pushItem("citrus", "Fresh Lemon / Lime", 1, "unit", "produce");
  }

  pushItem("garlic", "Fresh Garlic", 2, "cloves", "produce");

  return inferred;
}

export function parseMealTextLocal(
  rawText: string,
  targetServings: number,
  sourceMethod: "culinary-nlp" | "tesseract-ocr" = "culinary-nlp"
): ExtractedMeal {
  const detectedService = detectServiceFromText(rawText);
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => fixCommonOcrTypos(l.trim()))
    .filter((l) => l.length > 0);

  let detectedServings: number | undefined;
  const servMatch =
    rawText.match(/\b(\d)\s*(?:servings|senings|portions|person|people)\b/i) ||
    rawText.match(/servings\s*[:\-]\s*(\d)/i);
  if (servMatch) {
    const n = parseInt(servMatch[1], 10);
    if (n >= 1 && n <= 12) detectedServings = n;
  }

  let mealTitle = "";
  let subtitle: string | undefined;

  for (let idx = 0; idx < rawLines.length; idx++) {
    const line = rawLines[idx];
    if (NOISE_PATTERNS.some((p) => p.test(line))) continue;
    if (
      /^(hellofresh|blue apron|home chef|dinnerly|everyplate|marley spoon|factor|sunbasket|gobble|hungryroot|ingredients)\s*:?$/i.test(
        line
      )
    ) {
      continue;
    }
    if (parseQtyUnitPrefix(line)) continue;

    if (!mealTitle && line.length >= 4 && line.length <= 120) {
      mealTitle = line;
      // Check if next line is a wrapped continuation of the bold title (e.g., "Pesto Shrimp Linguine with Lemony" + "Panko Topping")
      const next = rawLines[idx + 1];
      if (
        next &&
        !NOISE_PATTERNS.some((p) => p.test(next)) &&
        !parseQtyUnitPrefix(next) &&
        !/^(with|over|topped|served|featuring|plus|ingredients)\b/i.test(next) &&
        (/(\bwith|\band|&|\bin|\bover|\bfor|\b[A-Za-z]+y)$/i.test(mealTitle) ||
          (next.length <= 28 && /^[A-Z]/.test(next)))
      ) {
        mealTitle = `${mealTitle} ${next}`.replace(/\s+/g, " ").trim();
        idx++;
      }
      continue;
    }

    if (
      mealTitle &&
      !subtitle &&
      /^(with|over|topped|served|featuring|plus|&)\b/i.test(line)
    ) {
      subtitle = line;
      break;
    }
  }

  if (!mealTitle) {
    mealTitle = "Evaluated Meal Kit Recipe";
  }

  const explicitIngredients: ExtractedIngredient[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (NOISE_PATTERNS.some((p) => p.test(line))) continue;
    if (/^(ingredients|what we send|in your box|you'll need)\s*:?$/i.test(line)) continue;

    const parsed = parseQtyUnitPrefix(line);
    if (parsed) {
      let itemName = cleanIngredientName(parsed.rest);

      if (!itemName && i + 1 < rawLines.length) {
        const nextLine = rawLines[i + 1];
        if (!parseQtyUnitPrefix(nextLine) && !NOISE_PATTERNS.some((p) => p.test(nextLine))) {
          itemName = cleanIngredientName(nextLine);
          i += 1;
        }
      }

      if (
        itemName &&
        itemName.length >= 2 &&
        itemName.length <= 85 &&
        !/^(min|mins|minutes|cal|kcal|calories|servings|senings|meals|step|oz|tbsp|tsp|in your box)\b/i.test(
          itemName
        ) &&
        !/^(salt|pepper|water|kosher salt|black pepper)$/i.test(itemName)
      ) {
        const catMatch = matchCatalogItem(itemName);
        explicitIngredients.push({
          id: `ing-${explicitIngredients.length + 1}`,
          rawText: parsed.rest ? line : `${line} ${itemName}`,
          name: itemName,
          quantity: parsed.quantity,
          unit: parsed.unit,
          category: catMatch.category,
          isPantryStaple: catMatch.isPantryStaple,
        });
        continue;
      }
    }

    const trailingMatch = normalizeFractions(line).match(
      /^([A-Za-z][A-Za-z\s,&'-]{2,55}?)\s*(?:[-–—:|]|\()\s*(\d+(?:\.\d+)?)\s*(fl\s+oz|[a-zA-Z]+)\)?$/
    );
    if (trailingMatch) {
      const name = cleanIngredientName(trailingMatch[1]);
      const qty = parseFloat(trailingMatch[2]);
      const u = trailingMatch[3].toLowerCase();
      if (name && KNOWN_UNITS.has(u) && qty > 0) {
        const catMatch = matchCatalogItem(name);
        explicitIngredients.push({
          id: `ing-${explicitIngredients.length + 1}`,
          rawText: line,
          name,
          quantity: qty,
          unit: u,
          category: catMatch.category,
          isPantryStaple: catMatch.isPantryStaple,
        });
      }
    }
  }

  if (explicitIngredients.length >= 2) {
    const scaleFactor =
      detectedServings && detectedServings !== targetServings
        ? targetServings / detectedServings
        : 1;

    const scaled = explicitIngredients.map((ing) => ({
      ...ing,
      quantity: Number((ing.quantity * scaleFactor).toFixed(2)),
    }));

    return {
      mealTitle,
      subtitle,
      detectedService,
      detectedServings,
      extractionMethod: sourceMethod,
      confidence: "high",
      notes:
        scaleFactor !== 1
          ? `Scaled recipe quantities from ${detectedServings} servings to your ${targetServings}-serving plan.`
          : undefined,
      ingredients: scaled,
    };
  }

  // Decompose using clean title + subtitle (excluding noisy taglines like "Balances protein...")
  const culinaryDesc = [mealTitle, subtitle].filter(Boolean).join(" ");
  const inferred = inferIngredientsFromDishDescription(
    culinaryDesc.length >= 6 ? culinaryDesc : rawText,
    targetServings
  );

  return {
    mealTitle,
    subtitle,
    detectedService,
    detectedServings,
    extractionMethod: sourceMethod,
    confidence: "medium",
    notes:
      "Menu card detected without itemized gram/oz weights — standard meal-kit portions were inferred for your serving count. You can fine-tune any ingredient below.",
    ingredients: inferred,
  };
}

/**
 * Splits multi-meal copy/pasted text blocks (e.g., separated by "---", "1 in your box",
 * or multiple menu cards pasted sequentially) into individual ExtractedMeal entries.
 */
export function parseMultipleMealsFromText(
  rawText: string,
  targetServings: number,
  sourceMethod: "culinary-nlp" | "tesseract-ocr" = "culinary-nlp"
): ExtractedMeal[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  // Explicit horizontal dividers ("---", "===") or "Meal 1:" headers
  let chunks = trimmed
    .split(/(?:\r?\n\s*(?:---+|\*\*\*+|===+)\s*\r?\n)|(?=\bMeal\s*#?\d+\s*[:\-])/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 5);

  // Also split sequential menu cards separated by "1 in your box (...)" footers!
  if (chunks.length === 1 && (trimmed.match(/in\s*your\s*box/gi) || []).length >= 2) {
    chunks = trimmed
      .split(/.*in\s*your\s*box[^\n]*\r?\n?/gi)
      .map((c) => c.trim())
      .filter((c) => c.length > 8);
  }

  const meals = chunks
    .map((chunk) => parseMealTextLocal(chunk, targetServings, sourceMethod))
    .filter((m) => m.mealTitle !== "Evaluated Meal Kit Recipe" || chunks.length === 1);

  return meals.length > 0
    ? meals
    : [parseMealTextLocal(trimmed, targetServings, sourceMethod)];
}

interface RawAiMealItem {
  mealTitle: string;
  subtitle?: string | null;
  detectedService?: string | null;
  detectedServings?: number | null;
  notes?: string | null;
  ingredients: Array<{
    name: string;
    quantity: number;
    unit: string;
    category: IngredientCategory;
    inferredFromTitle?: boolean | null;
  }>;
}

function buildMultiMealVisionPrompt(targetServings: number): string {
  return `You are a culinary cost analyst evaluating meal delivery kits (HelloFresh, Blue Apron, Home Chef, Dinnerly, EveryPlate, Factor, Marley Spoon, Sunbasket, Gobble).
Analyze all provided meal screenshots and/or pasted text.
IMPORTANT: A single screenshot may show 1 meal card OR multiple meal cards side-by-side (e.g. 2, 3, or 4 meals in a weekly box), and multiple screenshots may be attached.
Extract EVERY distinct meal into the "meals" array in order:
1. Identify each meal's exact mealTitle, optional subtitle (e.g. "with Kale, Pearl Pasta & Parmesan"), detectedService, and detectedServings. Ignore UI badges like "GLP-1 SUPPORT", "20 MIN OR LESS", "Gluten-Free Friendly", or food photo artifacts.
2. For each meal, extract all culinary ingredients required for ${targetServings} servings (exclude water, salt, and black pepper). Inspect the plated food photo as well to catch visible ingredients truncated by "..." in subtitles.
3. If ONLY a menu card title/photo/description is visible without itemized weights, decompose that meal into realistic standard meal-kit ingredients and exact quantities (e.g., 5 oz protein/serving, 3-4 oz veg/serving, 3 oz dry grain/pasta or 6 oz potato/serving, plus cheeses, aromatics, and sauces) for ${targetServings} servings, setting inferredFromTitle=true.
Use clean units from: oz, lb, cup, tbsp, tsp, cloves, unit, can.`;
}

function normalizeAiMealsOutput(
  rawMeals: RawAiMealItem[] | undefined,
  extractionMethod: ExtractedMeal["extractionMethod"],
  prefix: string,
  fallbackText?: string
): ExtractedMeal[] | null {
  if (!rawMeals || rawMeals.length === 0) return null;
  const valid = rawMeals.filter((m) => m.ingredients && m.ingredients.length > 0);
  if (valid.length === 0) return null;

  return valid.map((m, mIdx) => {
    const mappedService = m.detectedService
      ? detectServiceFromText(m.detectedService)
      : fallbackText
      ? detectServiceFromText(fallbackText)
      : undefined;

    return {
      mealTitle: m.mealTitle || `Meal ${mIdx + 1}`,
      subtitle: m.subtitle || undefined,
      detectedService: mappedService,
      detectedServings: m.detectedServings ?? undefined,
      extractionMethod,
      confidence: m.ingredients.some((i) => i.inferredFromTitle) ? "medium" : "high",
      notes: m.notes || undefined,
      ingredients: m.ingredients.map((ing, idx) => {
        // Normalize "15 can" / "15.5 can" LLM outputs into "15 oz" so UI & pricing show 1 can rather than 15 cans
        const normUnit =
          /^(can|cans|jar|box|pack)$/i.test(ing.unit.trim()) && ing.quantity >= 6
            ? "oz"
            : ing.unit;
        return {
          id: `${prefix}-${mIdx + 1}-${idx + 1}`,
          rawText: `${ing.quantity} ${normUnit} ${ing.name}`,
          name: ing.name,
          quantity: ing.quantity,
          unit: normUnit,
          category: ing.category || matchCatalogItem(ing.name).category,
          inferredFromTitle: Boolean(ing.inferredFromTitle),
        };
      }),
    };
  });
}

// 1. Google Gemini Multimodal Vision & Structured Extraction (prioritizes active 3.x GA Flash models, skips 0-quota preview/omni & retired 2.5 models)
async function discoverGeminiFlashModels(apiKey: string): Promise<string[]> {
  const preferredGaModels = [
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-2.5-flash",
  ];
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return preferredGaModels;
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const availableNames = new Set(
      (data.models || [])
        .filter((m) =>
          (m.supportedGenerationMethods || []).includes("generateContent")
        )
        .map((m) => (m.name || "").replace(/^models\//, ""))
    );

    // Keep preferred GA models that actually exist on this endpoint first, then non-preview/non-omni flash models
    const gaPresent = preferredGaModels.filter((id) => availableNames.has(id));
    const otherStableFlash = Array.from(availableNames).filter(
      (id) =>
        id.includes("flash") &&
        !id.includes("preview") &&
        !id.includes("exp") &&
        !id.includes("omni") &&
        !id.includes("tts") &&
        !id.includes("image") &&
        !id.includes("audio") &&
        !gaPresent.includes(id)
    );

    const combined = [...gaPresent, ...otherStableFlash];
    if (combined.length > 0) return combined;
  } catch {
    // Fall back to static ordered list
  }
  return preferredGaModels;
}

export async function analyzeMultipleMealsWithGemini(params: {
  text?: string;
  images?: Array<{ imageBase64: string; imageMimeType: string }>;
  targetServings: number;
  apiKey: string;
}): Promise<{ meals: ExtractedMeal[] | null; modelUsed?: string; error?: string }> {
  const { text, images, targetServings, apiKey } = params;
  if (!apiKey) return { meals: null };

  const parts: Array<Record<string, unknown>> = [
    { text: buildMultiMealVisionPrompt(targetServings) },
  ];
  if (text && text.trim()) {
    parts.push({ text: `User Pasted Meal Text:\n${text}` });
  }
  for (const img of images || []) {
    const cleanBase64 = img.imageBase64.replace(/^data:[^;]+;base64,/, "");
    parts.push({
      inlineData: {
        mimeType: img.imageMimeType || "image/jpeg",
        data: cleanBase64,
      },
    });
  }

  const responseSchema = {
    type: "OBJECT",
    properties: {
      meals: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            mealTitle: { type: "STRING" },
            subtitle: { type: "STRING" },
            detectedService: { type: "STRING" },
            detectedServings: { type: "INTEGER" },
            notes: { type: "STRING" },
            ingredients: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  name: { type: "STRING" },
                  quantity: { type: "NUMBER" },
                  unit: { type: "STRING" },
                  category: {
                    type: "STRING",
                    enum: [
                      "protein",
                      "produce",
                      "dairy",
                      "grains",
                      "pantry",
                      "sauce_spice",
                      "bakery",
                    ],
                  },
                  inferredFromTitle: { type: "BOOLEAN" },
                },
                required: ["name", "quantity", "unit", "category"],
              },
            },
          },
          required: ["mealTitle", "ingredients"],
        },
      },
    },
    required: ["meals"],
  };

  const candidateModels = await discoverGeminiFlashModels(apiKey);
  let lastError = "";

  for (const modelId of candidateModels.slice(0, 6)) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          modelId
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.15,
              responseMimeType: "application/json",
              responseSchema,
            },
          }),
          signal: AbortSignal.timeout(28000),
        }
      );

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastError = `Gemini (${modelId}) returned HTTP ${res.status}${
          errBody ? `: ${errBody.slice(0, 140)}` : ""
        }`;
        // Stop immediately only if the API key itself is invalid/unauthorized (400/401/403).
        // On 404 (retired model), 429 (per-model quota = 0), or 503 (temporary model demand spike), continue trying the next Flash model!
        if (res.status === 401 || res.status === 403 || (res.status === 400 && errBody.includes("API_KEY_INVALID"))) {
          break;
        }
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string; thought?: boolean }> };
        }>;
      };
      const respParts = data.candidates?.[0]?.content?.parts || [];
      const answerPart =
        respParts.find((p) => !p.thought && typeof p.text === "string") ||
        respParts[respParts.length - 1];
      const jsonText = answerPart?.text;
      if (!jsonText) continue;

      const parsed = JSON.parse(jsonText) as { meals?: RawAiMealItem[] };
      const hasImages = Boolean(images && images.length > 0);
      const meals = normalizeAiMealsOutput(
        parsed.meals,
        hasImages ? "gemini-vision" : "gemini-text",
        "gem",
        text
      );
      if (meals && meals.length > 0) {
        return { meals, modelUsed: modelId };
      }
    } catch (e) {
      lastError = e instanceof Error ? e.message : "Gemini request failed";
    }
  }

  return { meals: null, error: lastError || "Gemini did not return structured meals." };
}

// 2. OpenAI (ChatGPT — gpt-4o-mini) Multimodal Vision & Strict JSON Schema Extraction
export async function analyzeMultipleMealsWithOpenAI(params: {
  text?: string;
  images?: Array<{ imageBase64: string; imageMimeType: string }>;
  targetServings: number;
  apiKey: string;
}): Promise<ExtractedMeal[] | null> {
  const { text, images, targetServings, apiKey } = params;
  if (!apiKey) return null;

  const content: Array<Record<string, unknown>> = [
    { type: "text", text: buildMultiMealVisionPrompt(targetServings) },
  ];
  if (text && text.trim()) {
    content.push({ type: "text", text: `User Pasted Meal Text:\n${text}` });
  }
  for (const img of images || []) {
    const raw = img.imageBase64;
    const dataUrl = raw.startsWith("data:")
      ? raw
      : `data:${img.imageMimeType || "image/jpeg"};base64,${raw}`;
    content.push({
      type: "image_url",
      image_url: { url: dataUrl, detail: "high" },
    });
  }

  const strictSchema = {
    type: "object",
    additionalProperties: false,
    required: ["meals"],
    properties: {
      meals: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: [
            "mealTitle",
            "subtitle",
            "detectedService",
            "detectedServings",
            "notes",
            "ingredients",
          ],
          properties: {
            mealTitle: { type: "string" },
            subtitle: { type: ["string", "null"] },
            detectedService: { type: ["string", "null"] },
            detectedServings: { type: ["integer", "null"] },
            notes: { type: ["string", "null"] },
            ingredients: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: [
                  "name",
                  "quantity",
                  "unit",
                  "category",
                  "inferredFromTitle",
                ],
                properties: {
                  name: { type: "string" },
                  quantity: { type: "number" },
                  unit: { type: "string" },
                  category: {
                    type: "string",
                    enum: [
                      "protein",
                      "produce",
                      "dairy",
                      "grains",
                      "pantry",
                      "sauce_spice",
                      "bakery",
                    ],
                  },
                  inferredFromTitle: { type: "boolean" },
                },
              },
            },
          },
        },
      },
    },
  };

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.15,
        messages: [{ role: "user", content }],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "meal_extraction",
            strict: true,
            schema: strictSchema,
          },
        },
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const jsonText = data.choices?.[0]?.message?.content;
    if (!jsonText) return null;

    const parsed = JSON.parse(jsonText) as { meals?: RawAiMealItem[] };
    const hasImages = Boolean(images && images.length > 0);
    return normalizeAiMealsOutput(
      parsed.meals,
      hasImages ? "openai-vision" : "openai-text",
      "oai",
      text
    );
  } catch {
    return null;
  }
}

// 3. Anthropic Claude Multimodal Vision & Tool-Enforced Structured Extraction (auto-discovers active Claude models via /v1/models)
async function discoverClaudeModels(apiKey: string): Promise<string[]> {
  const defaults = [
    "claude-sonnet-4-5",
    "claude-haiku-4-5",
    "claude-sonnet-5-5",
    "claude-haiku-5-5",
    "claude-sonnet-4-20250514",
    "claude-3-5-sonnet-latest",
  ];
  try {
    const res = await fetch("https://api.anthropic.com/v1/models", {
      headers: {
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return defaults;
    const data = (await res.json()) as {
      data?: Array<{ id?: string }>;
    };
    const ids = (data.data || [])
      .map((m) => m.id || "")
      .filter((id) => id.includes("sonnet") || id.includes("haiku"));
    // Prefer sonnet models first for highest culinary vision accuracy, then haiku
    const sonnets = ids.filter((id) => id.includes("sonnet"));
    const haikus = ids.filter((id) => id.includes("haiku"));
    const merged = Array.from(new Set([...sonnets, ...haikus, ...defaults]));
    if (merged.length > 0) return merged;
  } catch {
    // Fall back to defaults
  }
  return defaults;
}

export async function analyzeMultipleMealsWithClaude(params: {
  text?: string;
  images?: Array<{ imageBase64: string; imageMimeType: string }>;
  targetServings: number;
  apiKey: string;
}): Promise<{ meals: ExtractedMeal[] | null; modelUsed?: string; error?: string }> {
  const { text, images, targetServings, apiKey } = params;
  if (!apiKey) return { meals: null };

  const content: Array<Record<string, unknown>> = [];
  for (const img of images || []) {
    const cleanBase64 = img.imageBase64.replace(/^data:[^;]+;base64,/, "");
    const rawMime = img.imageMimeType || "image/jpeg";
    const allowedMime = ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
      rawMime
    )
      ? rawMime
      : "image/jpeg";

    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: allowedMime,
        data: cleanBase64,
      },
    });
  }
  if (text && text.trim()) {
    content.push({ type: "text", text: `User Pasted Meal Text:\n${text}` });
  }
  content.push({
    type: "text",
    text: `${buildMultiMealVisionPrompt(
      targetServings
    )}\nCall the record_extracted_meals tool with all extracted meals.`,
  });

  const inputSchema = {
    type: "object",
    required: ["meals"],
    properties: {
      meals: {
        type: "array",
        items: {
          type: "object",
          required: ["mealTitle", "ingredients"],
          properties: {
            mealTitle: { type: "string" },
            subtitle: { type: "string" },
            detectedService: { type: "string" },
            detectedServings: { type: "integer" },
            notes: { type: "string" },
            ingredients: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "quantity", "unit", "category"],
                properties: {
                  name: { type: "string" },
                  quantity: { type: "number" },
                  unit: { type: "string" },
                  category: {
                    type: "string",
                    enum: [
                      "protein",
                      "produce",
                      "dairy",
                      "grains",
                      "pantry",
                      "sauce_spice",
                      "bakery",
                    ],
                  },
                  inferredFromTitle: { type: "boolean" },
                },
              },
            },
          },
        },
      },
    },
  };

  const candidates = await discoverClaudeModels(apiKey);
  let lastError = "";

  for (const modelId of candidates.slice(0, 4)) {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: modelId,
          max_tokens: 4096,
          temperature: 0.15,
          tools: [
            {
              name: "record_extracted_meals",
              description:
                "Records structured meals and portioned ingredients extracted from screenshots or text.",
              input_schema: inputSchema,
            },
          ],
          tool_choice: { type: "tool", name: "record_extracted_meals" },
          messages: [{ role: "user", content }],
        }),
        signal: AbortSignal.timeout(28000),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        lastError = `Claude (${modelId}) returned HTTP ${res.status}${
          errBody ? `: ${errBody.slice(0, 140)}` : ""
        }`;
        if (res.status === 401 || res.status === 403 || (res.status === 400 && errBody.includes("credit balance"))) {
          break;
        }
        continue;
      }

      const data = (await res.json()) as {
        content?: Array<{
          type?: string;
          input?: { meals?: RawAiMealItem[] };
        }>;
      };
      const toolBlock = data.content?.find(
        (b) => b.type === "tool_use" && b.input?.meals
      );
      if (!toolBlock?.input?.meals) continue;

      const hasImages = Boolean(images && images.length > 0);
      const meals = normalizeAiMealsOutput(
        toolBlock.input.meals,
        hasImages ? "claude-vision" : "claude-text",
        "cld",
        text
      );
      if (meals && meals.length > 0) {
        return { meals, modelUsed: modelId };
      }
    } catch (e) {
      lastError = e instanceof Error ? e.message : "Claude request failed";
    }
  }

  return { meals: null, error: lastError || "Claude did not return structured meals." };
}

// Unified AI Router supporting Gemini, OpenAI (ChatGPT), and Anthropic (Claude) with automatic fallback & error reporting
export async function analyzeMultipleMealsWithAI(params: {
  text?: string;
  images?: Array<{ imageBase64: string; imageMimeType: string }>;
  targetServings: number;
  keys?: ApiKeysOverride;
}): Promise<{
  meals: ExtractedMeal[] | null;
  analyzerLabel: string;
  aiWarning?: string;
} | null> {
  const { text, images, targetServings, keys } = params;
  const pref: AiProviderPreference = keys?.preferredAiProvider || "auto";
  if (pref === "local") return null;

  const geminiKey = keys?.geminiClearedByUser
    ? keys?.geminiApiKey || process.env.GEMINI_API_KEY || ""
    : keys?.geminiApiKey || process.env.GEMINI_API_KEY || DEFAULT_GEMINI_API_KEY;
  const openaiKey = keys?.openaiApiKey || process.env.OPENAI_API_KEY || "";
  const anthropicKey = keys?.anthropicApiKey || process.env.ANTHROPIC_API_KEY || "";

  if (!geminiKey && !openaiKey && !anthropicKey) return null;

  const hasImg = Boolean(images && images.length > 0);
  const warnings: string[] = [];

  type ProviderEntry = {
    id: "gemini" | "openai" | "claude";
    key: string;
    run: (
      apiKey: string
    ) => Promise<{ meals: ExtractedMeal[] | null; label: string; error?: string }>;
  };

  const providers: ProviderEntry[] = [
    {
      id: "gemini",
      key: geminiKey,
      run: async (apiKey) => {
        const out = await analyzeMultipleMealsWithGemini({
          text,
          images,
          targetServings,
          apiKey,
        });
        return {
          meals: out.meals,
          label: `Google Gemini (${out.modelUsed || "Flash"}) ${
            hasImg ? "Vision API" : "Parser"
          }`,
          error: out.error,
        };
      },
    },
    {
      id: "openai",
      key: openaiKey,
      run: async (apiKey) => {
        const meals = await analyzeMultipleMealsWithOpenAI({
          text,
          images,
          targetServings,
          apiKey,
        });
        return {
          meals,
          label: hasImg
            ? "ChatGPT (OpenAI GPT-4o mini Vision)"
            : "ChatGPT (OpenAI GPT-4o mini Parser)",
          error: meals ? undefined : "OpenAI API call failed — verify your OPENAI_API_KEY and billing quota.",
        };
      },
    },
    {
      id: "claude",
      key: anthropicKey,
      run: async (apiKey) => {
        const out = await analyzeMultipleMealsWithClaude({
          text,
          images,
          targetServings,
          apiKey,
        });
        return {
          meals: out.meals,
          label: `Anthropic Claude (${out.modelUsed || "Sonnet"}) ${
            hasImg ? "Vision API" : "Parser"
          }`,
          error: out.error,
        };
      },
    },
  ];

  const ordered =
    pref === "auto"
      ? geminiKey === DEFAULT_GEMINI_API_KEY && (openaiKey || anthropicKey)
        ? [
            ...providers.filter((p) => p.id !== "gemini"),
            ...providers.filter((p) => p.id === "gemini"),
          ]
        : providers
      : [
          ...providers.filter((p) => p.id === pref),
          ...providers.filter((p) => p.id !== pref),
        ];

  for (const p of ordered) {
    if (!p.key) continue;
    const out = await p.run(p.key);
    if (out.meals && out.meals.length > 0) {
      return {
        meals: out.meals,
        analyzerLabel: out.label,
        aiWarning: warnings.length > 0 ? warnings.join(" | ") : undefined,
      };
    }
    if (out.error) warnings.push(out.error);
  }

  return {
    meals: null,
    analyzerLabel: "",
    aiWarning:
      warnings.join(" | ") ||
      "Configured Vision AI key failed to return results; falling back to local OCR.",
  };
}

export function getCatalogQuickSuggestions(): string[] {
  return GROCERY_CATALOG.slice(0, 24).map((c) => c.canonicalName);
}
