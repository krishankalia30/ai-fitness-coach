
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { checkRateLimit } from "@/lib/rate-limit";

// ==========================================
// 1. REQUEST VALIDATION
// ==========================================

const RequestSchema = z.object({
  imageBase64: z.string().min(50).max(11_000_000),
  mimeType: z
    .enum(["image/jpeg", "image/png", "image/webp"])
    .default("image/jpeg"),
  provider: z.enum(["auto", "openai", "gemini"]).default("auto"),
});

// ==========================================
// 2. AI RESPONSE VALIDATION
// ==========================================

const NutritionResponseSchema = z.object({
  mealTitle: z.string().min(1),
  items: z.array(
    z.object({
      name: z.string().min(1),
      portionSize: z.string().min(1),
      calories: z.number().nonnegative(),
      proteinG: z.number().nonnegative(),
      carbsG: z.number().nonnegative(),
      fatG: z.number().nonnegative(),
      fibreG: z.number().nonnegative().default(0),
      sugarG: z.number().nonnegative().default(0),
    })
  ).min(1),
});

// ==========================================
// 3. AI INSTRUCTIONS
// ==========================================

const SYSTEM_PROMPT = `
You are a meal image analysis assistant specializing in nutrition.

Analyze the provided meal photograph.

Return ONLY valid JSON using this exact structure:

{
  "mealTitle": "Short descriptive meal name",
  "items": [
    {
      "name": "Food item name",
      "portionSize": "Estimated portion, for example 180g or 1 cup",
      "calories": 250,
      "proteinG": 20,
      "carbsG": 30,
      "fatG": 8,
      "fibreG": 4,
      "sugarG": 3
    }
  ]
}

Instructions:
- Identify each visible food item separately.
- Estimate realistic serving sizes.
- Estimate calories and macronutrients conservatively.
- Use numbers, not strings, for nutritional values.
- Do not invent ingredients that cannot reasonably be identified.
- Do not claim exact nutritional accuracy from an image.
- Return valid JSON only.
`;

// ==========================================
// 4. JSON EXTRACTION
// ==========================================

function extractJSON(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}

// ==========================================
// 5. IMAGE DATA VALIDATION
// ==========================================

function normalizeBase64(value: string): string {
  return value.replace(
    /^data:image\/(?:jpeg|png|webp);base64,/i,
    ""
  ).replace(/\s/g, "");
}

// ==========================================
// 6. API ROUTE
// ==========================================

export async function POST(req: NextRequest) {
  // Rate limiting
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  const rate = checkRateLimit(`analyze-meal:${ip}`, 15, 60_000);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: `Too many requests. Retry in ${rate.resetInSeconds}s.`,
      },
      { status: 429 }
    );
  }

  // Parse request
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = RequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message:
          "Invalid image payload. Use JPEG, PNG or WebP under 8MB.",
      },
      { status: 400 }
    );
  }

  const { provider, mimeType } = parsed.data;

  const imageBase64 = normalizeBase64(parsed.data.imageBase64);

  // Validate Base64 format
  if (
  !imageBase64 ||
  !/^[A-Za-z0-9+/]+={0,2}$/.test(imageBase64) ||
  imageBase64.length % 4 === 1
) {
  return NextResponse.json(
    {
      error: "INVALID_IMAGE",
      message: "The uploaded image data is invalid.",
    },
    { status: 400 }
  );
}

  // Check decoded image size
  const imageBytes = Math.floor((imageBase64.length * 3) / 4);

  if (imageBytes > 8 * 1024 * 1024) {
    return NextResponse.json(
      {
        error: "IMAGE_TOO_LARGE",
        message: "Please upload an image smaller than 8MB.",
      },
      { status: 413 }
    );
  }

  // API keys
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!openaiKey && !geminiKey) {
    return NextResponse.json(
      {
        error: "AI_KEYS_MISSING",
        message: "No AI Vision API key is configured on the server.",
      },
      { status: 503 }
    );
  }

  // Explicit provider validation
  if (provider === "gemini" && !geminiKey) {
    return NextResponse.json(
      {
        error: "GEMINI_KEY_MISSING",
        message: "Gemini API key is not configured.",
      },
      { status: 503 }
    );
  }

  if (provider === "openai" && !openaiKey) {
    return NextResponse.json(
      {
        error: "OPENAI_KEY_MISSING",
        message: "OpenAI API key is not configured.",
      },
      { status: 503 }
    );
  }

  // Auto selection: Gemini first if available, otherwise OpenAI.
  const useGemini =
    provider === "gemini" ||
    (provider === "auto" && !!geminiKey);

  try {
    // ======================================
    // 7. GEMINI VISION
    // ======================================

    if (useGemini && geminiKey) {
      const genAI = new GoogleGenerativeAI(geminiKey);

      const model = genAI.getGenerativeModel({
        model: "gemini-3.5-flash-lite",
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const result = await model.generateContent([
        SYSTEM_PROMPT,
        {
          inlineData: {
            data: imageBase64,
            mimeType,
          },
        },
      ]);

      const responseText = result.response.text();

      if (!responseText) {
        throw new Error("Gemini returned an empty response.");
      }

      const json = extractJSON(responseText);

      const validated = NutritionResponseSchema.safeParse(json);

      if (!validated.success) {
        throw new Error(
          `Gemini response validation failed: ${validated.error.message}`
        );
      }

      return NextResponse.json({
        ...validated.data,
        provider: "Google Gemini Vision (gemini-3.5-flash-lite)",
        estimated: true,
      });
    }

    // ======================================
    // 8. OPENAI VISION
    // ======================================

    if (openaiKey) {
      const openai = new OpenAI({
        apiKey: openaiKey,
        timeout: 45_000,
        maxRetries: 1,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        response_format: {
          type: "json_object",
        },
        messages: [
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Analyze this meal photograph and return structured nutrition JSON.",
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`,
                  detail: "high",
                },
              },
            ],
          },
        ],
        max_tokens: 1000,
      });

      const raw = completion.choices[0]?.message?.content;

      if (!raw) {
        throw new Error("OpenAI returned an empty response.");
      }

      const json = extractJSON(raw);

      const validated = NutritionResponseSchema.safeParse(json);

      if (!validated.success) {
        throw new Error(
          `OpenAI response validation failed: ${validated.error.message}`
        );
      }

      return NextResponse.json({
        ...validated.data,
        provider: "OpenAI Vision (gpt-4o-mini)",
        estimated: true,
      });
    }

    return NextResponse.json(
      {
        error: "AI_PROVIDER_UNAVAILABLE",
        message: "The requested AI provider is unavailable.",
      },
      { status: 503 }
    );
  } catch (err) {
    // Safe diagnostic logging: never log API keys or image contents.
    console.error("Meal analysis failed:", {
      name: err instanceof Error ? err.name : "UnknownError",
      message: err instanceof Error ? err.message : "Unknown error",
    });

    return NextResponse.json(
      {
        error: "ANALYSIS_FAILED",
        message: "Meal analysis failed. Please try again.",
      },
      { status: 500 }
    );
  }
}
