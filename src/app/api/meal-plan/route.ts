import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { checkRateLimit } from "@/lib/rate-limit";

const MealPlanRequestSchema = z.object({
  dietaryPreference: z.string().default("Balanced"),
  isVegetarian: z.boolean().default(false),
  dailyCalorieTarget: z.number().min(1000).max(6000),
  proteinTargetG: z.number().min(30).max(400),
  allergies: z.array(z.string()).default([]),
  restrictions: z.string().default(""),
  mealsPerDay: z.number().min(2).max(5).default(4),
  budgetLevel: z.enum(["budget", "moderate", "flexible"]).default("moderate"),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rate = checkRateLimit(`meal-plan:${ip}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: `Too many requests. Retry in ${rate.resetInSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON", message: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = MealPlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR", message: "Invalid meal preferences." }, { status: 400 });
  }

  const prefs = parsed.data;
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!openaiKey && !geminiKey) {
    return NextResponse.json(
      {
        error: "AI_KEYS_MISSING",
        message: "Configure OPENAI_API_KEY or GEMINI_API_KEY in .env.local to generate custom AI meal plans.",
      },
      { status: 503 }
    );
  }

  const prompt = `Create a 7-day personalized meal plan as valid JSON.
Constraints:
- Dietary preference: ${prefs.dietaryPreference}
- Vegetarian only: ${prefs.isVegetarian ? "YES (strictly no meat, poultry, or fish)" : "NO"}
- Daily Calorie Target: ~${prefs.dailyCalorieTarget} kcal
- Daily Protein Target: ~${prefs.proteinTargetG}g
- STRICT ALLERGIES TO NEVER INCLUDE: ${prefs.allergies.length > 0 ? prefs.allergies.join(", ") : "None"}
- Additional restrictions: ${prefs.restrictions || "None"}
- Meals per day: ${prefs.mealsPerDay} (chosen from breakfast, lunch, dinner, snacks)
- Budget level: ${prefs.budgetLevel}

Return ONLY JSON matching:
{
  "title": "Plan title",
  "days": [
    {
      "day": "Monday",
      "meals": [
        {
          "id": "unique-id",
          "mealType": "breakfast" | "lunch" | "dinner" | "snacks",
          "name": "Meal Name",
          "ingredients": ["ingredient 1", "ingredient 2"],
          "portionSize": "1 bowl (350g)",
          "instructions": ["Step 1", "Step 2"],
          "calories": 500,
          "proteinG": 35,
          "carbsG": 50,
          "fatG": 15
        }
      ]
    }
  ],
  "groceryList": [
    { "item": "Chicken breast (1.5kg)", "category": "Proteins", "checked": false }
  ]
}
Include all 7 days Monday through Sunday.`;

  try {
    let rawJson = "";
    if (geminiKey) {
      const genAI = new GoogleGenerativeAI(geminiKey);
      const model = genAI.getGenerativeModel({
        model: "gemini-3.5-flash-lite",
        generationConfig: { responseMimeType: "application/json" },
      });
      const res = await model.generateContent(prompt);
      rawJson = res.response.text();
    } else if (openaiKey) {
      const openai = new OpenAI({ apiKey: openaiKey });
      const res = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [{ role: "user", content: prompt }],
      });
      rawJson = res.choices[0]?.message?.content || "{}";
    }

    const plan = JSON.parse(rawJson);

    // Safety check: verify no declared allergy appears in meal names or ingredients
    if (prefs.allergies.length > 0 && Array.isArray(plan.days)) {
      const lowerAllergies = prefs.allergies.map((a) => a.toLowerCase().trim()).filter(Boolean);
      for (const day of plan.days) {
        for (const meal of day.meals || []) {
          const text = `${meal.name} ${(meal.ingredients || []).join(" ")}`.toLowerCase();
          for (const allergy of lowerAllergies) {
            if (text.includes(allergy)) {
              return NextResponse.json(
                { error: "ALLERGY_GUARD_TRIGGERED", message: `Generated plan contained restricted allergen (${allergy}). Please retry.` },
                { status: 422 }
              );
            }
          }
        }
      }
    }

    return NextResponse.json(plan);
  } catch (err) {
    console.error("Meal plan generation error:", err);
    return NextResponse.json(
      { error: "GENERATION_FAILED", message: "Failed to generate meal plan. Please try again." },
      { status: 500 }
    );
  }
}
