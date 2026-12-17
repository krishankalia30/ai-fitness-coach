"use client";

import React, { Suspense, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  Upload,
  Sparkles,
  Trash2,
  Check,
  ChefHat,
  Utensils,
  RefreshCw,
  Heart,
  ShoppingCart,
  AlertTriangle,
  X,
  Info,
} from "lucide-react";
import { useFitness } from "@/lib/store";
import { getTodayISO } from "@/data/defaults";
import { createClient } from "@/lib/supabase/client";
import { buildAllergySafeSampleMealPlan } from "@/lib/allergy-safe-meals";
import type {
  FoodItem,
  MealPlan,
  MealPlanPreferences,
  MealType,
} from "@/types/fitness";

function NutritionContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "meal-prep" ? "meal-prep" : "analyze";
  const [activeTab, setActiveTab] = useState<"analyze" | "meal-prep">(initialTab);

  const {
    meals,
    addMeal,
    deleteMeal,
    mealPlans,
    saveMealPlan,
    user,
    profile,
  } = useFitness();

  // ================= PHOTO ANALYSIS STATE =================
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<"image/jpeg" | "image/png" | "image/webp">("image/jpeg");

  const [analyzing, setAnalyzing] = useState(false);
  const [aiSetupMissing, setAiSetupMissing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [draftTitle, setDraftTitle] = useState("");
  const [draftProvider, setDraftProvider] = useState<string>("");
  const [draftItems, setDraftItems] = useState<FoodItem[]>([]);
  const [portionMultiplier, setPortionMultiplier] = useState<number>(1);
  const [mealType, setMealType] = useState<MealType>("lunch");
  const [savingMeal, setSavingMeal] = useState(false);

  const todayISO = getTodayISO();
  const todayMeals = useMemo(
    () => meals.filter((m) => m.mealDate === todayISO),
    [meals, todayISO]
  );

  // ================= MEAL PREP STATE =================
  const [prefs, setPrefs] = useState<MealPlanPreferences>({
    dietaryPreference: "High Protein Balanced",
    isVegetarian: false,
    dailyCalorieTarget: profile.dailyCalorieTarget,
    proteinTargetG: profile.dailyProteinTarget,
    allergies: [],
    restrictions: "",
    mealsPerDay: 4,
    budgetLevel: "moderate",
  });
  const [allergyInput, setAllergyInput] = useState("");
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planKeysMissing, setPlanKeysMissing] = useState(false);
  const [favoriteMealIds, setFavoriteMealIds] = useState<Set<string>>(new Set());

  const activeMealPlan: MealPlan | undefined = mealPlans[0];
  const [selectedPlanDay, setSelectedPlanDay] = useState(0);

  // ================= CAMERA & UPLOAD HANDLERS =================
  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API is not supported in this browser. Please upload a photo instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError("Camera permission denied or unavailable. Allow camera access or upload an image.");
    }
  };

  
const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];

  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    setAnalysisError("Please select a JPEG, PNG, or WebP image.");
    e.target.value = "";
    return;
  }

  if (file.size === 0) {
    setAnalysisError("The selected image is empty.");
    e.target.value = "";
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    setAnalysisError("Image must be under 8 MB.");
    e.target.value = "";
    return;
  }

  setAnalysisError(null);
  setDraftItems([]);
  setDraftTitle("");
  setAiSetupMissing(false);

  const reader = new FileReader();

  reader.onload = () => {
    const result = String(reader.result || "");
    const separatorIndex = result.indexOf(",");

    if (separatorIndex === -1) {
      setAnalysisError("Could not read this image. Please try another.");
      return;
    }

    const base64 = result.slice(separatorIndex + 1);

    if (!base64 || base64.length < 50) {
      setAnalysisError("The selected image appears to be invalid.");
      return;
    }

    setPreviewUrl(result);
    setImageBase64(base64);
    setMimeType(file.type as "image/jpeg" | "image/png" | "image/webp");
  };

  reader.onerror = () => {
    setAnalysisError("Failed to read the image. Please try again.");
  };

  reader.readAsDataURL(file);
};

const capturePhoto = () => {
  const video = videoRef.current;

  if (!video || !video.videoWidth || !video.videoHeight) {
    setCameraError("Camera is not ready. Please wait and try again.");
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext("2d");

  if (!ctx) {
    setCameraError("Could not capture the photo.");
    return;
  }

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  canvas.toBlob(
    (blob) => {
      if (!blob) {
        setCameraError("Could not process the captured photo.");
        return;
      }

      const reader = new FileReader();

      reader.onload = () => {
        const result = String(reader.result || "");
        const separatorIndex = result.indexOf(",");

        if (separatorIndex === -1) {
          setCameraError("Could not process the captured photo.");
          return;
        }

        setPreviewUrl(result);
        setImageBase64(result.slice(separatorIndex + 1));
        setMimeType("image/jpeg");
        setCameraError(null);
        setAnalysisError(null);
        setDraftItems([]);
        setDraftTitle("");
        stopCamera();
      };

      reader.onerror = () => {
        setCameraError("Failed to process the captured photo.");
      };

      reader.readAsDataURL(blob);
    },
    "image/jpeg",
    0.85
  );
};

const submitForAnalysis = async () => {
  if (!imageBase64 || analyzing) return;

  if (imageBase64.length < 50) {
    setAnalysisError("Invalid image data. Please upload your photo again.");
    return;
  }

  setAnalyzing(true);
  setAnalysisError(null);
  setAiSetupMissing(false);
  setDraftItems([]);

  try {
    const res = await fetch("/api/analyze-meal", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        imageBase64,
        mimeType,
        provider: "gemini",
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      if (
        data?.error === "AI_KEYS_MISSING" ||
        data?.error === "GEMINI_KEY_MISSING"
      ) {
        setAiSetupMissing(true);
      } else {
        setAnalysisError(
          data?.message || `Analysis failed (HTTP ${res.status}).`
        );
      }
      return;
    }

    if (
      !data?.mealTitle ||
      !Array.isArray(data.items) ||
      data.items.length === 0
    ) {
      setAnalysisError("AI returned an invalid meal analysis. Please try again.");
      return;
    }

    setDraftTitle(data.mealTitle);
    setDraftProvider(data.provider || "Google Gemini Vision");
    setPortionMultiplier(1);

    setDraftItems(
      data.items.map((item: Omit<FoodItem, "id">, i: number) => ({
        ...item,
        id: `fi-${Date.now()}-${i}`,
      }))
    );
  } catch (error) {
    console.error("Meal analysis request failed:", error);
    setAnalysisError(
      "Unable to connect to the meal analysis service. Please try again."
    );
  } finally {
    setAnalyzing(false);
  }
};


  const clearImage = () => {
    setPreviewUrl(null);
    setImageBase64(null);
    setDraftItems([]);
    setDraftTitle("");
    setAnalysisError(null);
    setAiSetupMissing(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const loadSampleAnalysisDemo = () => {
    setAiSetupMissing(false);
    setAnalysisError(null);
    setDraftTitle("Chicken Rice Bowl (Sample Demo)");
    setDraftProvider("Sample Demo");
    setPortionMultiplier(1);
    setDraftItems([
      {
        id: `demo-fi-${Date.now()}`,
        name: "Grilled Chicken Breast, Rice & Steamed Veggies",
        portionSize: "1 bowl (420g)",
        calories: 550,
        proteinG: 42,
        carbsG: 58,
        fatG: 16,
        fibreG: 7,
        sugarG: 4,
      },
    ]);
  };

  const updateDraftItem = (id: string, field: keyof FoodItem, value: string | number) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const scaledTotals = useMemo(() => {
    const mult = portionMultiplier;
    return draftItems.reduce(
      (acc, item) => ({
        calories: acc.calories + Math.round(item.calories * mult),
        proteinG: acc.proteinG + Math.round(item.proteinG * mult * 10) / 10,
        carbsG: acc.carbsG + Math.round(item.carbsG * mult * 10) / 10,
        fatG: acc.fatG + Math.round(item.fatG * mult * 10) / 10,
        fibreG: acc.fibreG + Math.round(item.fibreG * mult * 10) / 10,
        sugarG: acc.sugarG + Math.round(item.sugarG * mult * 10) / 10,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0, sugarG: 0 }
    );
  }, [draftItems, portionMultiplier]);

  const handleSaveMeal = async () => {
    if (draftItems.length === 0) return;
    setSavingMeal(true);
    let uploadedUrl: string | undefined;

    // Upload to Supabase Storage if authenticated and an image exists
    const supabase = createClient();
    if (user && supabase && imageBase64) {
      try {
        const bytes = Uint8Array.from(atob(imageBase64), (c) => c.charCodeAt(0));
        const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
        const filePath = `${user.id}/${Date.now()}.${ext}`;
        const { data: uploadData } = await supabase.storage
          .from("meal-photos")
          .upload(filePath, bytes, { contentType: mimeType });
        if (uploadData?.path) {
          uploadedUrl = uploadData.path;
        }
      } catch {
        // Non-blocking storage upload
      }
    }

    await addMeal({
      mealType,
      mealDate: todayISO,
      title: draftTitle || "Logged Meal",
      imageUrl: uploadedUrl,
      totalCalories: scaledTotals.calories,
      totalProteinG: scaledTotals.proteinG,
      totalCarbsG: scaledTotals.carbsG,
      totalFatG: scaledTotals.fatG,
      totalFibreG: scaledTotals.fibreG,
      totalSugarG: scaledTotals.sugarG,
      aiProvider: draftProvider,
      items: draftItems.map((it) => ({
        ...it,
        calories: Math.round(it.calories * portionMultiplier),
        proteinG: Math.round(it.proteinG * portionMultiplier * 10) / 10,
        carbsG: Math.round(it.carbsG * portionMultiplier * 10) / 10,
        fatG: Math.round(it.fatG * portionMultiplier * 10) / 10,
        fibreG: Math.round(it.fibreG * portionMultiplier * 10) / 10,
        sugarG: Math.round(it.sugarG * portionMultiplier * 10) / 10,
      })),
    });

    setSavingMeal(false);
    clearImage();
  };

  // ================= MEAL PREP HANDLERS =================
  const addAllergy = () => {
    const clean = allergyInput.trim();
    if (!clean) return;
    if (!prefs.allergies.includes(clean)) {
      setPrefs((p) => ({ ...p, allergies: [...p.allergies, clean] }));
    }
    setAllergyInput("");
  };

  const handleGenerateMealPlan = async () => {
    setGeneratingPlan(true);
    setPlanError(null);
    setPlanKeysMissing(false);
    try {
      const res = await fetch("/api/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prefs),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.error === "AI_KEYS_MISSING") {
          setPlanKeysMissing(true);
        } else {
          setPlanError(data.message || "Failed to generate meal plan.");
        }
        return;
      }

      const plan: MealPlan = {
        id: `mp-${Date.now()}`,
        title: data.title || "AI Personalized Meal Plan",
        preferences: prefs,
        days: data.days || [],
        groceryList: data.groceryList || [],
        createdAt: new Date().toISOString(),
      };
      await saveMealPlan(plan);
    } catch {
      setPlanError("Network error while generating meal plan.");
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleLoadSampleMealPlan = async () => {
    setPlanKeysMissing(false);
    const sample = buildAllergySafeSampleMealPlan(prefs);
    await saveMealPlan(sample);
  };

  const toggleGroceryItem = async (idx: number) => {
    if (!activeMealPlan) return;
    const nextList = activeMealPlan.groceryList.map((g, i) =>
      i === idx ? { ...g, checked: !g.checked } : g
    );
    await saveMealPlan({ ...activeMealPlan, groceryList: nextList });
  };

  const replaceMealInPlan = async (dayIdx: number, mealIdx: number) => {
    if (!activeMealPlan) return;
    const fallback = buildAllergySafeSampleMealPlan(prefs);
    const replacement =
      fallback.days[(dayIdx + 1) % fallback.days.length]?.meals[mealIdx] ||
      fallback.days[0].meals[0];
    if (!replacement) return;
    const nextDays = activeMealPlan.days.map((d, di) => {
      if (di !== dayIdx) return d;
      return {
        ...d,
        meals: d.meals.map((m, mi) =>
          mi === mealIdx ? { ...replacement, id: `rep-${Date.now()}` } : m
        ),
      };
    });
    await saveMealPlan({ ...activeMealPlan, days: nextDays });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">Nutrition &amp; AI Meal Coach</h1>
        <p className="text-sm text-[#92949F]">
          Snap or upload meal photos for structured AI macro estimates, or build allergy-safe weekly meal plans.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-[#17181D] border border-[#24262F] w-fit">
        <button
          onClick={() => setActiveTab("analyze")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "analyze"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <Camera className="w-4 h-4" /> AI Meal Photo Analysis
        </button>
        <button
          onClick={() => setActiveTab("meal-prep")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "meal-prep"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <ChefHat className="w-4 h-4" /> AI Meal Preparation
        </button>
      </div>

      {/* TAB 1: AI MEAL PHOTO ANALYSIS */}
      {activeTab === "analyze" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Camera / Upload + Results Editor */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#9271FF]" /> Capture or Upload Meal
                </h2>
                <button
                  onClick={loadSampleAnalysisDemo}
                  className="text-xs font-semibold text-[#9271FF] hover:underline"
                >
                  Try Sample Demo
                </button>
              </div>

              {cameraError && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200">
                  {cameraError}
                </div>
              )}

              {cameraOpen ? (
                <div className="space-y-3">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full rounded-2xl bg-black max-h-80 object-cover"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={capturePhoto}
                      className="flex-1 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
                    >
                      Take Photo
                    </button>
                    <button
                      onClick={stopCamera}
                      className="px-4 py-2.5 rounded-xl bg-[#202127] text-xs font-semibold text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : previewUrl ? (
                <div className="space-y-3">
                  <div className="relative rounded-2xl overflow-hidden border border-[#2D303B]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Selected meal preview"
                      className="w-full max-h-72 object-cover"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-3 right-3 p-2 rounded-full bg-[#101114]/80 text-white hover:bg-red-500 transition"
                      aria-label="Remove image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={submitForAnalysis}
                      disabled={analyzing}
                      className="flex-1 py-3 rounded-xl bg-[#9271FF] text-white text-xs font-bold flex items-center justify-center gap-2 hover:brightness-110 transition disabled:opacity-60"
                    >
                      <Sparkles className="w-4 h-4" />
                      {analyzing ? "Analyzing with AI Vision..." : "Analyze Meal Photo"}
                    </button>
                    <button
                      onClick={openCamera}
                      className="px-4 py-3 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white"
                    >
                      Retake
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={openCamera}
                    className="p-6 rounded-2xl bg-[#202127] hover:bg-[#272932] border border-dashed border-[#343746] flex flex-col items-center justify-center gap-2 text-center transition"
                  >
                    <Camera className="w-7 h-7 text-[#B8F36B]" />
                    <span className="text-sm font-bold text-white">Open Camera</span>
                    <span className="text-xs text-[#92949F]">Snap a live meal photo</span>
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-6 rounded-2xl bg-[#202127] hover:bg-[#272932] border border-dashed border-[#343746] flex flex-col items-center justify-center gap-2 text-center transition"
                  >
                    <Upload className="w-7 h-7 text-[#9271FF]" />
                    <span className="text-sm font-bold text-white">Upload Photo</span>
                    <span className="text-xs text-[#92949F]">JPEG, PNG, or WebP (max 8MB)</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              )}

              {aiSetupMissing && (
                <div className="p-4 rounded-2xl bg-[#9271FF]/15 border border-[#9271FF]/40 space-y-2 text-xs text-[#e0d8ff]">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#9271FF]" /> AI Vision API Keys Not Configured
                  </div>
                  <p>
                    Add <code className="font-mono">OPENAI_API_KEY</code> or{" "}
                    <code className="font-mono">GEMINI_API_KEY</code> in{" "}
                    <code className="font-mono">.env.local</code> to enable real-time photo analysis.
                  </p>
                  <button
                    onClick={loadSampleAnalysisDemo}
                    className="px-3.5 py-2 rounded-xl bg-[#9271FF] text-white font-bold"
                  >
                    Run Sample AI Analysis Demo
                  </button>
                </div>
              )}

              {analysisError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
                  {analysisError}
                </div>
              )}

              <div className="p-3 rounded-xl bg-[#202127]/70 border border-[#2A2C35] text-[11px] text-[#92949F] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Photograph-based calorie and macro estimates are approximate and can vary significantly based on hidden oils, sauces, and portion sizes. You can edit all values below before saving.
                </span>
              </div>
            </div>

            {/* Editable Nutritional Results Card */}
            {draftItems.length > 0 && (
              <div className="bg-[#17181D] border border-[#B8F36B]/30 rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    className="text-lg font-bold text-white bg-transparent border-b border-[#2D303B] focus:border-[#B8F36B] focus:outline-none flex-1"
                  />
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#9271FF]/20 text-[#d4c7ff]">
                    {draftProvider}
                  </span>
                </div>

                {/* Portion multiplier */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#92949F]">Portion Size Adjustment:</span>
                  <div className="flex gap-1.5">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((mult) => (
                      <button
                        key={mult}
                        onClick={() => setPortionMultiplier(mult)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          portionMultiplier === mult
                            ? "bg-[#B8F36B] text-[#101114]"
                            : "bg-[#202127] text-[#92949F]"
                        }`}
                      >
                        {mult}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary Macros */}
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Calories</div>
                    <div className="text-sm font-bold text-[#B8F36B]">{scaledTotals.calories} kcal</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Protein</div>
                    <div className="text-sm font-bold text-white">{scaledTotals.proteinG}g</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Carbs</div>
                    <div className="text-sm font-bold text-white">{scaledTotals.carbsG}g</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Fat</div>
                    <div className="text-sm font-bold text-white">{scaledTotals.fatG}g</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Fibre</div>
                    <div className="text-sm font-bold text-white">{scaledTotals.fibreG}g</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#202127]">
                    <div className="text-[10px] text-[#92949F]">Sugar</div>
                    <div className="text-sm font-bold text-white">{scaledTotals.sugarG}g</div>
                  </div>
                </div>

                {/* Individual Editable Food Items */}
                <div className="space-y-3">
                  {draftItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-[#202127] border border-[#2C2F3A] space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateDraftItem(item.id, "name", e.target.value)}
                          className="px-3 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-xs font-semibold text-white"
                          placeholder="Food name"
                        />
                        <input
                          type="text"
                          value={item.portionSize}
                          onChange={(e) => updateDraftItem(item.id, "portionSize", e.target.value)}
                          className="px-3 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-xs text-[#92949F]"
                          placeholder="Portion size"
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <label className="text-[10px] text-[#92949F]">kcal</label>
                          <input
                            type="number"
                            value={item.calories}
                            onChange={(e) =>
                              updateDraftItem(item.id, "calories", parseInt(e.target.value, 10) || 0)
                            }
                            className="w-full px-2 py-1 rounded bg-[#14151A] border border-[#2D303B] text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#92949F]">Protein (g)</label>
                          <input
                            type="number"
                            value={item.proteinG}
                            onChange={(e) =>
                              updateDraftItem(item.id, "proteinG", parseFloat(e.target.value) || 0)
                            }
                            className="w-full px-2 py-1 rounded bg-[#14151A] border border-[#2D303B] text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#92949F]">Carbs (g)</label>
                          <input
                            type="number"
                            value={item.carbsG}
                            onChange={(e) =>
                              updateDraftItem(item.id, "carbsG", parseFloat(e.target.value) || 0)
                            }
                            className="w-full px-2 py-1 rounded bg-[#14151A] border border-[#2D303B] text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-[#92949F]">Fat (g)</label>
                          <input
                            type="number"
                            value={item.fatG}
                            onChange={(e) =>
                              updateDraftItem(item.id, "fatG", parseFloat(e.target.value) || 0)
                            }
                            className="w-full px-2 py-1 rounded bg-[#14151A] border border-[#2D303B] text-white"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Save to Meal Slot */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <select
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as MealType)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white capitalize"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="dinner">Dinner</option>
                    <option value="snacks">Snacks</option>
                  </select>
                  <button
                    onClick={handleSaveMeal}
                    disabled={savingMeal}
                    className="flex-1 py-2.5 px-5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold flex items-center justify-center gap-2 hover:brightness-105 transition"
                  >
                    <Check className="w-4 h-4" />
                    {savingMeal ? "Saving..." : "Save to Daily Log"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right: Daily Food History */}
          <div className="lg:col-span-5 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4 h-fit">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Utensils className="w-4 h-4 text-[#B8F36B]" /> Today&apos;s Food History
              </h2>
              <span className="text-xs text-[#92949F]">{todayMeals.length} entries</span>
            </div>

            {todayMeals.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#92949F]">
                No meals logged today yet. Analyze a meal photo or run the sample demo to log your first meal.
              </div>
            ) : (
              <div className="space-y-3">
                {todayMeals.map((m) => (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-2xl bg-[#202127] border border-[#2A2C35] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#B8F36B]/15 text-[#B8F36B]">
                          {m.mealType}
                        </span>
                        <span className="text-xs font-bold text-white truncate">{m.title}</span>
                      </div>
                      <div className="text-xs text-[#92949F]">
                        <strong className="text-white">{m.totalCalories} kcal</strong> • P:{" "}
                        {m.totalProteinG}g • C: {m.totalCarbsG}g • F: {m.totalFatG}g
                      </div>
                    </div>
                    <button
                      onClick={() => deleteMeal(m.id)}
                      className="p-1.5 rounded-lg text-[#92949F] hover:text-red-400 hover:bg-red-500/15 transition"
                      aria-label="Delete meal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI MEAL PREPARATION */}
      {activeTab === "meal-prep" && (
        <div className="space-y-6">
          {/* Preferences Form */}
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Personalized Meal Plan Generator</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-[#92949F] block mb-1">Dietary Preference</label>
                <input
                  type="text"
                  value={prefs.dietaryPreference}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, dietaryPreference: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                />
              </div>
              <div>
                <label className="text-[#92949F] block mb-1">Daily Calories (kcal)</label>
                <input
                  type="number"
                  value={prefs.dailyCalorieTarget}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      dailyCalorieTarget: parseInt(e.target.value, 10) || 2000,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                />
              </div>
              <div>
                <label className="text-[#92949F] block mb-1">Protein Target (g)</label>
                <input
                  type="number"
                  value={prefs.proteinTargetG}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      proteinTargetG: parseInt(e.target.value, 10) || 140,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                />
              </div>
              <div>
                <label className="text-[#92949F] block mb-1">Meals Per Day</label>
                <select
                  value={prefs.mealsPerDay}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, mealsPerDay: parseInt(e.target.value, 10) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                >
                  <option value={3}>3 meals</option>
                  <option value={4}>4 meals</option>
                  <option value={5}>5 meals</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-[#92949F] block mb-1">
                  Food Allergies (strictly excluded)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={allergyInput}
                    onChange={(e) => setAllergyInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addAllergy())}
                    placeholder="e.g. peanuts, shellfish, dairy"
                    className="flex-1 px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                  />
                  <button
                    type="button"
                    onClick={addAllergy}
                    className="px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white font-semibold"
                  >
                    Add
                  </button>
                </div>
                {prefs.allergies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {prefs.allergies.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[11px]"
                      >
                        No {a}
                        <button
                          onClick={() =>
                            setPrefs((p) => ({
                              ...p,
                              allergies: p.allergies.filter((x) => x !== a),
                            }))
                          }
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[#92949F] block mb-1">Budget Level</label>
                <select
                  value={prefs.budgetLevel}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      budgetLevel: e.target.value as MealPlanPreferences["budgetLevel"],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                >
                  <option value="budget">Budget-Friendly</option>
                  <option value="moderate">Moderate</option>
                  <option value="flexible">Flexible</option>
                </select>
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] w-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.isVegetarian}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, isVegetarian: e.target.checked }))
                    }
                    className="accent-[#B8F36B]"
                  />
                  <span className="text-white font-semibold">Vegetarian Only</span>
                </label>
              </div>
            </div>

            {planKeysMissing && (
              <div className="p-3.5 rounded-2xl bg-[#9271FF]/15 border border-[#9271FF]/35 text-xs text-[#e0d8ff] flex flex-wrap items-center justify-between gap-3">
                <span>
                  AI API keys are not configured in <code className="font-mono">.env.local</code>. You can load an allergy-safe sample weekly plan to test the calendar and grocery list.
                </span>
                <button
                  onClick={handleLoadSampleMealPlan}
                  className="px-3.5 py-2 rounded-xl bg-[#9271FF] text-white font-bold"
                >
                  Load Allergy-Safe Sample Plan
                </button>
              </div>
            )}

            {planError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
                {planError}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleGenerateMealPlan}
                disabled={generatingPlan}
                className="px-5 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold flex items-center gap-2 hover:brightness-105 transition disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {generatingPlan ? "Generating 7-Day Plan..." : "Generate Weekly Meal Plan"}
              </button>
              <button
                onClick={handleLoadSampleMealPlan}
                className="px-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white"
              >
                Use Allergy-Safe Template
              </button>
            </div>
          </div>

          {/* Weekly Meal Plan Viewer + Grocery List */}
          {activeMealPlan && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-white">{activeMealPlan.title}</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMealPlan.days.map((d, idx) => (
                      <button
                        key={d.day}
                        onClick={() => setSelectedPlanDay(idx)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                          selectedPlanDay === idx
                            ? "bg-[#B8F36B] text-[#101114]"
                            : "bg-[#202127] text-[#92949F]"
                        }`}
                      >
                        {d.day.slice(0, 3)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {activeMealPlan.days[selectedPlanDay]?.meals.map((meal, mIdx) => {
                    const isFav = favoriteMealIds.has(meal.id);
                    return (
                      <div
                        key={meal.id}
                        className="p-4 rounded-2xl bg-[#202127] border border-[#2C2F3A] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#9271FF]/20 text-[#d8cbff]">
                              {meal.mealType}
                            </span>
                            <h4 className="text-sm font-bold text-white mt-1">{meal.name}</h4>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                setFavoriteMealIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(meal.id)) next.delete(meal.id);
                                  else next.add(meal.id);
                                  return next;
                                })
                              }
                              className={`p-1.5 rounded-lg ${
                                isFav ? "text-rose-400 bg-rose-500/15" : "text-[#92949F]"
                              }`}
                              aria-label="Favorite meal"
                            >
                              <Heart className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => replaceMealInPlan(selectedPlanDay, mIdx)}
                              className="p-1.5 rounded-lg text-[#92949F] hover:text-[#B8F36B]"
                              title="Replace meal"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-[#92949F]">
                          <strong className="text-white">{meal.calories} kcal</strong> • P:{" "}
                          {meal.proteinG}g • C: {meal.carbsG}g • F: {meal.fatG}g • {meal.portionSize}
                        </div>
                        <div className="text-xs text-[#92949F]">
                          <span className="text-white font-semibold">Ingredients:</span>{" "}
                          {meal.ingredients.join(", ")}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Grocery Checklist */}
              <div className="lg:col-span-4 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-3 h-fit">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[#B8F36B]" /> Grocery Checklist
                </h3>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {activeMealPlan.groceryList.map((g, i) => (
                    <label
                      key={i}
                      className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#202127] text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={g.checked}
                        onChange={() => toggleGroceryItem(i)}
                        className="accent-[#B8F36B]"
                      />
                      <span className={g.checked ? "line-through text-[#92949F]" : "text-white"}>
                        {g.item}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function NutritionPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#92949F]">Loading nutrition hub...</div>}>
      <NutritionContent />
    </Suspense>
  );
}
