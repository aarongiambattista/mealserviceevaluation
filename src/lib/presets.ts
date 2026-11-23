import { MealServiceName } from "./types";

export interface SamplePreset {
  id: string;
  badge: string;
  expectedTier: "Good Value" | "OK Value" | "Bad Value" | "Menu Card";
  service: MealServiceName;
  weeklyCost: number;
  mealsPerWeek: number;
  servingsPerMeal: number;
  mealText: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "dinnerly-salmon",
    badge: "Dinnerly • Salmon",
    expectedTier: "Good Value",
    service: "Dinnerly",
    weeklyCost: 49.99,
    mealsPerWeek: 3,
    servingsPerMeal: 2,
    mealText: `Dinnerly
Pan-Seared Garlic Butter Salmon
with Crispy Yukon Gold Potatoes & Garlicky Green Beans
2 Servings

Ingredients:
12 oz Atlantic Salmon Fillets
12 oz Yukon Gold Potatoes
6 oz Trimmed Green Beans
1 Lemon
2 cloves Garlic
2 tbsp Garlic Herb Butter`,
  },
  {
    id: "hellofresh-chicken",
    badge: "HelloFresh • Parm Chicken",
    expectedTier: "OK Value",
    service: "HelloFresh",
    weeklyCost: 71.93,
    mealsPerWeek: 3,
    servingsPerMeal: 2,
    mealText: `HelloFresh
Crispy Parmesan Chicken
with Garlic Scallion Couscous & Lemon Roasted Broccoli
35 min • 2 Servings

10 ounce
Chicken Breast Strips
8 ounce
Broccoli Florets
5 ounce
Pearled Couscous
1.5 ounce
Shredded Parmesan Cheese
½ cup
Panko Breadcrumbs
2 tablespoon
Sour Cream
2 unit
Scallions
1 unit
Lemon
2 clove
Garlic`,
  },
  {
    id: "blueapron-pasta",
    badge: "Blue Apron • Veggie Pasta",
    expectedTier: "Bad Value",
    service: "Blue Apron",
    weeklyCost: 77.95,
    mealsPerWeek: 3,
    servingsPerMeal: 2,
    mealText: `Blue Apron
Creamy Mushroom & Spinach Rigatoni
with Parmesan & Toasted Garlic Breadcrumbs
2 Servings

8 oz Rigatoni Pasta
6 oz Cremini Mushrooms
4 oz Baby Spinach
2 cloves Garlic
2 oz Mascarpone Cream Cheese
1.5 oz Grated Parmesan Cheese
1/4 cup Panko Breadcrumbs
1 tbsp Tuscan Spice Blend`,
  },
  {
    id: "homechef-menucard",
    badge: "Home Chef • Menu Title Only",
    expectedTier: "Menu Card",
    service: "Home Chef",
    weeklyCost: 68.95,
    mealsPerWeek: 3,
    servingsPerMeal: 2,
    mealText: `Home Chef
Firecracker Beef Meatballs
with Roasted Green Beans & Scallion Jasmine Rice
Prep & Cook: 30 min • 760 Calories`,
  },
];
