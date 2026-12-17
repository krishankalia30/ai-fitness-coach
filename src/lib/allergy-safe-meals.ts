import { DAYS_OF_WEEK, type MealPlan, type MealPlanPreferences, type PlannedMeal } from "@/types/fitness";

const TEMPLATE_MEALS: PlannedMeal[] = [
  {
    id: "tm-b1",
    mealType: "breakfast",
    name: "Greek Yogurt & Berry Power Bowl",
    ingredients: ["Greek yogurt (200g)", "Rolled oats (40g)", "Blueberries (80g)", "Chia seeds (10g)"],
    portionSize: "1 bowl (330g)",
    instructions: ["Layer Greek yogurt and oats in a bowl.", "Top with blueberries and chia seeds."],
    calories: 390,
    proteinG: 26,
    carbsG: 48,
    fatG: 9,
  },
  {
    id: "tm-b2",
    mealType: "breakfast",
    name: "Spinach & Egg White Scramble with Toast",
    ingredients: ["Egg whites (200g)", "Whole egg (1)", "Spinach (60g)", "Whole-grain toast (2 slices)"],
    portionSize: "1 plate (340g)",
    instructions: ["Sauté spinach in a non-stick pan.", "Scramble eggs and serve with toasted bread."],
    calories: 410,
    proteinG: 34,
    carbsG: 38,
    fatG: 11,
  },
  {
    id: "tm-l1",
    mealType: "lunch",
    name: "Grilled Chicken & Quinoa Harvest Bowl",
    ingredients: ["Chicken breast (170g)", "Cooked quinoa (150g)", "Roasted broccoli (120g)", "Olive oil (1 tbsp)"],
    portionSize: "1 bowl (450g)",
    instructions: ["Season and grill chicken breast.", "Serve over warm quinoa and roasted broccoli."],
    calories: 560,
    proteinG: 46,
    carbsG: 50,
    fatG: 17,
  },
  {
    id: "tm-l2",
    mealType: "lunch",
    name: "Mediterranean Chickpea & Tofu Salad",
    ingredients: ["Firm tofu (180g)", "Chickpeas (120g)", "Cucumber & tomatoes (150g)", "Lemon olive oil dressing"],
    portionSize: "1 large bowl (460g)",
    instructions: ["Pan-sear cubed tofu until golden.", "Toss with chickpeas, chopped veggies, and dressing."],
    calories: 520,
    proteinG: 32,
    carbsG: 52,
    fatG: 18,
  },
  {
    id: "tm-d1",
    mealType: "dinner",
    name: "Baked Salmon, Sweet Potato & Asparagus",
    ingredients: ["Salmon fillet (170g)", "Sweet potato (200g)", "Asparagus (120g)", "Lemon & herbs"],
    portionSize: "1 plate (490g)",
    instructions: ["Bake salmon and asparagus at 200°C for 15 minutes.", "Serve alongside roasted sweet potato."],
    calories: 590,
    proteinG: 40,
    carbsG: 48,
    fatG: 24,
  },
  {
    id: "tm-d2",
    mealType: "dinner",
    name: "Lentil & Vegetable Stir-Fry with Brown Rice",
    ingredients: ["Cooked brown rice (160g)", "Red lentils (140g)", "Bell peppers & snap peas (150g)", "Ginger & garlic"],
    portionSize: "1 bowl (450g)",
    instructions: ["Stir-fry vegetables with ginger and garlic.", "Simmer with cooked lentils and serve over brown rice."],
    calories: 510,
    proteinG: 26,
    carbsG: 76,
    fatG: 8,
  },
  {
    id: "tm-s1",
    mealType: "snacks",
    name: "Apple Slices & Pumpkin Seed Butter",
    ingredients: ["Medium apple (1)", "Pumpkin seed butter (25g)"],
    portionSize: "1 snack plate",
    instructions: ["Slice apple and serve with seed butter."],
    calories: 230,
    proteinG: 7,
    carbsG: 26,
    fatG: 12,
  },
  {
    id: "tm-s2",
    mealType: "snacks",
    name: "Edamame & Sea Salt",
    ingredients: ["Steamed edamame pods (150g)", "Sea salt pinch"],
    portionSize: "1 cup",
    instructions: ["Steam edamame for 5 minutes and sprinkle with sea salt."],
    calories: 190,
    proteinG: 17,
    carbsG: 14,
    fatG: 8,
  },
];

export function buildAllergySafeSampleMealPlan(prefs: MealPlanPreferences): MealPlan {
  const lowerAllergies = prefs.allergies.map((a) => a.toLowerCase().trim()).filter(Boolean);

  const safePool = TEMPLATE_MEALS.filter((meal) => {
    const text = `${meal.name} ${meal.ingredients.join(" ")}`.toLowerCase();
    if (prefs.isVegetarian && (text.includes("chicken") || text.includes("salmon"))) {
      return false;
    }
    return !lowerAllergies.some((allergy) => text.includes(allergy));
  });

  const pick = (type: PlannedMeal["mealType"], idx: number): PlannedMeal => {
    const matches = safePool.filter((m) => m.mealType === type);
    const chosen = matches.length > 0 ? matches[idx % matches.length] : safePool[idx % Math.max(1, safePool.length)] || TEMPLATE_MEALS[0];
    return { ...chosen, id: `${chosen.id}-${idx}-${Date.now()}` };
  };

  const days = DAYS_OF_WEEK.map((day, dIdx) => {
    const meals: PlannedMeal[] = [
      pick("breakfast", dIdx),
      pick("lunch", dIdx),
      pick("dinner", dIdx),
    ];
    if (prefs.mealsPerDay >= 4) {
      meals.push(pick("snacks", dIdx));
    }
    return { day, meals };
  });

  const grocerySet = new Set<string>();
  days.forEach((d) => d.meals.forEach((m) => m.ingredients.forEach((ing) => grocerySet.add(ing))));

  return {
    id: `mp-${Date.now()}`,
    title: `${prefs.dietaryPreference} Weekly Plan (Sample)`,
    preferences: prefs,
    days,
    groceryList: Array.from(grocerySet).map((item) => ({
      item,
      category: "Ingredients",
      checked: false,
    })),
    createdAt: new Date().toISOString(),
  };
}
