"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  buildSampleDemoData,
  createStarterWorkoutPlan,
  DEFAULT_HABITS,
  DEFAULT_PROFILE,
  getTodayISO,
} from "@/data/defaults";
import type {
  BodyMetric,
  DailyHabit,
  HabitLog,
  MealEntry,
  MealPlan,
  UserProfile,
  WaterLog,
  WorkoutPlan,
  WorkoutSession,
} from "@/types/fitness";

const GUEST_STORAGE_KEY = "afc_guest_data_v1";

interface GuestStorePayload {
  profile: UserProfile;
  workoutPlans: WorkoutPlan[];
  sessions: WorkoutSession[];
  meals: MealEntry[];
  mealPlans: MealPlan[];
  habits: DailyHabit[];
  habitLogs: HabitLog[];
  bodyMetrics: BodyMetric[];
  waterLogs: WaterLog[];
  todaySteps: number;
  isDemoMode: boolean;
}

interface FitnessContextValue {
  isLoading: boolean;
  user: User | null;
  isGuest: boolean;
  isDemoMode: boolean;
  hasGuestDataToTransfer: boolean;
  supabaseConfigured: boolean;
  profile: UserProfile;
  workoutPlans: WorkoutPlan[];
  sessions: WorkoutSession[];
  meals: MealEntry[];
  mealPlans: MealPlan[];
  habits: DailyHabit[];
  habitLogs: HabitLog[];
  bodyMetrics: BodyMetric[];
  waterLogs: WaterLog[];
  todaySteps: number;

  // Actions
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  addMeal: (meal: Omit<MealEntry, "id" | "createdAt">) => Promise<void>;
  deleteMeal: (id: string) => Promise<void>;
  addWater: (amountMl: number, date?: string) => Promise<void>;
  setTodaySteps: (steps: number) => Promise<void>;
  addBodyMetric: (weightKg: number, date?: string, steps?: number, notes?: string) => Promise<void>;
  saveWorkoutPlan: (plan: WorkoutPlan) => Promise<void>;
  deleteWorkoutPlan: (planId: string) => Promise<void>;
  addWorkoutSession: (session: Omit<WorkoutSession, "id">) => Promise<void>;
  toggleHabitLog: (habitId: string, date?: string) => Promise<void>;
  addCustomHabit: (title: string, targetLabel: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  saveMealPlan: (plan: MealPlan) => Promise<void>;
  loadSampleDemo: () => void;
  clearDemoAndReset: () => void;
  transferGuestDataToAccount: () => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshData: () => Promise<void>;
}

const FitnessContext = createContext<FitnessContextValue | null>(null);

function emptyGuestPayload(): GuestStorePayload {
  return {
    profile: { ...DEFAULT_PROFILE },
    workoutPlans: [],
    sessions: [],
    meals: [],
    mealPlans: [],
    habits: [...DEFAULT_HABITS],
    habitLogs: [],
    bodyMetrics: [],
    waterLogs: [],
    todaySteps: 0,
    isDemoMode: false,
  };
}

export function FitnessProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [hasGuestDataToTransfer, setHasGuestDataToTransfer] = useState(false);

  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [habits, setHabits] = useState<DailyHabit[]>(DEFAULT_HABITS);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>([]);
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>([]);
  const [todaySteps, setTodayStepsState] = useState<number>(0);

  const supabaseConfigured = isSupabaseConfigured();

  const readGuestStorage = useCallback((): GuestStorePayload => {
    if (typeof window === "undefined") return emptyGuestPayload();
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (!raw) return emptyGuestPayload();
      const parsed = JSON.parse(raw) as Partial<GuestStorePayload>;
      return {
        ...emptyGuestPayload(),
        ...parsed,
        habits: parsed.habits && parsed.habits.length > 0 ? parsed.habits : [...DEFAULT_HABITS],
      };
    } catch {
      return emptyGuestPayload();
    }
  }, []);

  const writeGuestStorage = useCallback((payload: GuestStorePayload) => {
    if (typeof window === "undefined") return;
    try {
      localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  // Persist guest changes automatically when not authenticated
  useEffect(() => {
    if (isLoading || user) return;
    writeGuestStorage({
      profile,
      workoutPlans,
      sessions,
      meals,
      mealPlans,
      habits,
      habitLogs,
      bodyMetrics,
      waterLogs,
      todaySteps,
      isDemoMode,
    });
  }, [
    isLoading,
    user,
    profile,
    workoutPlans,
    sessions,
    meals,
    mealPlans,
    habits,
    habitLogs,
    bodyMetrics,
    waterLogs,
    todaySteps,
    isDemoMode,
    writeGuestStorage,
  ]);

  const loadFromSupabase = useCallback(async (authUser: User) => {
    const supabase = createClient();
    if (!supabase) return;

    try {
      const [
        profileRes,
        plansRes,
        daysRes,
        exercisesRes,
        sessionsRes,
        setsRes,
        mealsRes,
        foodItemsRes,
        mealPlansRes,
        habitsRes,
        habitLogsRes,
        metricsRes,
        waterRes,
      ] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", authUser.id).single(),
        supabase.from("workout_plans").select("*").eq("user_id", authUser.id).order("created_at", { ascending: false }),
        supabase.from("workout_days").select("*").eq("user_id", authUser.id),
        supabase.from("workout_exercises").select("*").eq("user_id", authUser.id).order("order_index", { ascending: true }),
        supabase.from("workout_sessions").select("*").eq("user_id", authUser.id).order("started_at", { ascending: false }),
        supabase.from("workout_sets").select("*").eq("user_id", authUser.id),
        supabase.from("meals").select("*").eq("user_id", authUser.id).order("created_at", { ascending: false }),
        supabase.from("food_items").select("*").eq("user_id", authUser.id),
        supabase.from("meal_plans").select("*").eq("user_id", authUser.id).order("created_at", { ascending: false }),
        supabase.from("daily_habits").select("*").eq("user_id", authUser.id).order("created_at", { ascending: true }),
        supabase.from("habit_logs").select("*").eq("user_id", authUser.id),
        supabase.from("body_metrics").select("*").eq("user_id", authUser.id).order("recorded_date", { ascending: true }),
        supabase.from("water_logs").select("*").eq("user_id", authUser.id),
      ]);

      if (profileRes.data) {
        const p = profileRes.data;
        setProfile({
          id: p.id,
          fullName: p.full_name || authUser.user_metadata?.full_name || "Athlete",
          email: p.email || authUser.email || "",
          avatarUrl: p.avatar_url || undefined,
          age: p.age ?? undefined,
          heightCm: p.height_cm ? Number(p.height_cm) : undefined,
          weightKg: p.weight_kg ? Number(p.weight_kg) : undefined,
          fitnessExperience: p.fitness_experience || "intermediate",
          fitnessGoal: p.fitness_goal || "general_fitness",
          activityLevel: p.activity_level || "moderate",
          dietaryPreferences: p.dietary_preferences || [],
          dailyCalorieTarget: p.daily_calorie_target || 2200,
          dailyProteinTarget: p.daily_protein_target || 150,
          dailyCarbsTarget: p.daily_carbs_target || 240,
          dailyFatTarget: p.daily_fat_target || 70,
          dailyWaterTargetMl: p.daily_water_target_ml || 3000,
          dailyStepsTarget: p.daily_steps_target || 10000,
          unitPreference: p.unit_preference || "kg",
          notificationsEnabled: p.notifications_enabled ?? true,
        });
      }

      // Reconstruct workout plans
      const dayList = daysRes.data || [];
      const exList = exercisesRes.data || [];
      const mappedPlans: WorkoutPlan[] = (plansRes.data || []).map((pl) => ({
        id: pl.id,
        name: pl.name,
        description: pl.description || undefined,
        isActive: pl.is_active,
        createdAt: pl.created_at,
        updatedAt: pl.updated_at,
        days: dayList
          .filter((d) => d.plan_id === pl.id)
          .map((d) => ({
            id: d.id,
            dayOfWeek: d.day_of_week,
            title: d.title,
            isRestDay: d.is_rest_day,
            notes: d.notes || undefined,
            completedAt: d.completed_at,
            exercises: exList
              .filter((ex) => ex.workout_day_id === d.id)
              .map((ex) => ({
                id: ex.id,
                exerciseSlug: ex.exercise_slug,
                exerciseName: ex.exercise_name,
                sets: ex.sets,
                reps: ex.reps,
                weightKg: Number(ex.weight_kg),
                restSeconds: ex.rest_seconds,
                notes: ex.notes || undefined,
              })),
          })),
      }));
      setWorkoutPlans(mappedPlans);

      // Reconstruct sessions
      const setList = setsRes.data || [];
      setSessions(
        (sessionsRes.data || []).map((s) => ({
          id: s.id,
          planId: s.plan_id || undefined,
          workoutDayId: s.workout_day_id || undefined,
          title: s.title,
          startedAt: s.started_at,
          completedAt: s.completed_at || s.started_at,
          durationMinutes: s.duration_minutes || 0,
          totalSets: s.total_sets,
          totalVolumeKg: Number(s.total_volume_kg),
          notes: s.notes || undefined,
          sets: setList
            .filter((st) => st.session_id === s.id)
            .map((st) => ({
              id: st.id,
              exerciseSlug: st.exercise_slug,
              exerciseName: st.exercise_name,
              setNumber: st.set_number,
              repsCompleted: st.reps_completed,
              weightKg: Number(st.weight_kg),
              isPr: st.is_pr,
              completed: st.completed,
            })),
        }))
      );

      // Reconstruct meals
      const foodList = foodItemsRes.data || [];
      setMeals(
        (mealsRes.data || []).map((m) => ({
          id: m.id,
          mealType: m.meal_type,
          mealDate: m.meal_date,
          title: m.title,
          imageUrl: m.image_url || undefined,
          totalCalories: m.total_calories,
          totalProteinG: Number(m.total_protein_g),
          totalCarbsG: Number(m.total_carbs_g),
          totalFatG: Number(m.total_fat_g),
          totalFibreG: Number(m.total_fibre_g),
          totalSugarG: Number(m.total_sugar_g),
          aiProvider: m.ai_provider || undefined,
          notes: m.notes || undefined,
          createdAt: m.created_at,
          items: foodList
            .filter((fi) => fi.meal_id === m.id)
            .map((fi) => ({
              id: fi.id,
              name: fi.name,
              portionSize: fi.portion_size,
              calories: fi.calories,
              proteinG: Number(fi.protein_g),
              carbsG: Number(fi.carbs_g),
              fatG: Number(fi.fat_g),
              fibreG: Number(fi.fibre_g),
              sugarG: Number(fi.sugar_g),
            })),
        }))
      );

      // Meal plans
      setMealPlans(
        (mealPlansRes.data || []).map((mp) => ({
          id: mp.id,
          title: mp.title,
          preferences: mp.preferences,
          days: mp.days,
          groceryList: mp.grocery_list,
          createdAt: mp.created_at,
        }))
      );

      // Habits: seed defaults if user has none yet
      const userHabits = habitsRes.data || [];
      if (userHabits.length === 0) {
        const seeded = await supabase
          .from("daily_habits")
          .insert(
            DEFAULT_HABITS.map((h) => ({
              user_id: authUser.id,
              title: h.title,
              target_label: h.targetLabel,
              is_default: true,
            }))
          )
          .select();
        if (seeded.data) {
          setHabits(
            seeded.data.map((h) => ({
              id: h.id,
              title: h.title,
              targetLabel: h.target_label,
              isDefault: h.is_default,
            }))
          );
        }
      } else {
        setHabits(
          userHabits.map((h) => ({
            id: h.id,
            title: h.title,
            targetLabel: h.target_label,
            isDefault: h.is_default,
          }))
        );
      }

      setHabitLogs(
        (habitLogsRes.data || []).map((hl) => ({
          id: hl.id,
          habitId: hl.habit_id,
          logDate: hl.log_date,
          completed: hl.completed,
        }))
      );

      const metrics = (metricsRes.data || []).map((bm) => ({
        id: bm.id,
        recordedDate: bm.recorded_date,
        weightKg: Number(bm.weight_kg),
        steps: bm.steps ?? undefined,
        notes: bm.notes || undefined,
      }));
      setBodyMetrics(metrics);

      const today = getTodayISO();
      const todayMetric = metrics.find((m) => m.recordedDate === today);
      setTodayStepsState(todayMetric?.steps || 0);

      setWaterLogs(
        (waterRes.data || []).map((w) => ({
          id: w.id,
          logDate: w.log_date,
          amountMl: w.amount_ml,
        }))
      );

      // Check if local guest data exists for transfer
      const guest = readGuestStorage();
      const hasData =
        guest.workoutPlans.length > 0 ||
        guest.meals.length > 0 ||
        guest.sessions.length > 0 ||
        guest.bodyMetrics.length > 0 ||
        guest.waterLogs.length > 0 ||
        guest.mealPlans.length > 0 ||
        guest.habitLogs.length > 0;
      setHasGuestDataToTransfer(hasData && !guest.isDemoMode);
    } catch (err) {
      console.error("Failed to load Supabase data:", err);
    }
  }, [readGuestStorage]);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    const supabase = createClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        setUser(data.user);
        setIsDemoMode(false);
        await loadFromSupabase(data.user);
        setIsLoading(false);
        return;
      }
    }

    // Guest mode fallback
    setUser(null);
    const guest = readGuestStorage();
    setProfile(guest.profile);
    setWorkoutPlans(guest.workoutPlans);
    setSessions(guest.sessions);
    setMeals(guest.meals);
    setMealPlans(guest.mealPlans);
    setHabits(guest.habits);
    setHabitLogs(guest.habitLogs);
    setBodyMetrics(guest.bodyMetrics);
    setWaterLogs(guest.waterLogs);
    setTodayStepsState(guest.todaySteps);
    setIsDemoMode(guest.isDemoMode);
    setIsLoading(false);
  }, [loadFromSupabase, readGuestStorage]);

  useEffect(() => {
    queueMicrotask(() => {
      void refreshData();
    });
    const supabase = createClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        loadFromSupabase(session.user);
      } else {
        setUser(null);
      }
    });
    return () => subscription.unsubscribe();
  }, [refreshData, loadFromSupabase]);

  const updateProfile = async (patch: Partial<UserProfile>) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    const supabase = createClient();
    if (user && supabase) {
      await supabase
        .from("profiles")
        .update({
          full_name: next.fullName,
          avatar_url: next.avatarUrl ?? null,
          age: next.age ?? null,
          height_cm: next.heightCm ?? null,
          weight_kg: next.weightKg ?? null,
          fitness_experience: next.fitnessExperience,
          fitness_goal: next.fitnessGoal,
          activity_level: next.activityLevel,
          dietary_preferences: next.dietaryPreferences,
          daily_calorie_target: next.dailyCalorieTarget,
          daily_protein_target: next.dailyProteinTarget,
          daily_carbs_target: next.dailyCarbsTarget,
          daily_fat_target: next.dailyFatTarget,
          daily_water_target_ml: next.dailyWaterTargetMl,
          daily_steps_target: next.dailyStepsTarget,
          unit_preference: next.unitPreference,
          notifications_enabled: next.notificationsEnabled,
        })
        .eq("id", user.id);
    }
  };

  const addMeal = async (mealInput: Omit<MealEntry, "id" | "createdAt">) => {
    const localId = `meal-${Date.now()}`;
    const newMeal: MealEntry = {
      ...mealInput,
      id: localId,
      createdAt: new Date().toISOString(),
    };
    setMeals((prev) => [newMeal, ...prev]);

    const supabase = createClient();
    if (user && supabase) {
      const { data: insertedMeal } = await supabase
        .from("meals")
        .insert({
          user_id: user.id,
          meal_type: mealInput.mealType,
          meal_date: mealInput.mealDate,
          title: mealInput.title,
          image_url: mealInput.imageUrl ?? null,
          total_calories: mealInput.totalCalories,
          total_protein_g: mealInput.totalProteinG,
          total_carbs_g: mealInput.totalCarbsG,
          total_fat_g: mealInput.totalFatG,
          total_fibre_g: mealInput.totalFibreG,
          total_sugar_g: mealInput.totalSugarG,
          ai_provider: mealInput.aiProvider ?? null,
          notes: mealInput.notes ?? null,
        })
        .select()
        .single();

      if (insertedMeal && mealInput.items.length > 0) {
        await supabase.from("food_items").insert(
          mealInput.items.map((item) => ({
            meal_id: insertedMeal.id,
            user_id: user.id,
            name: item.name,
            portion_size: item.portionSize,
            calories: item.calories,
            protein_g: item.proteinG,
            carbs_g: item.carbsG,
            fat_g: item.fatG,
            fibre_g: item.fibreG,
            sugar_g: item.sugarG,
          }))
        );
        setMeals((prev) =>
          prev.map((m) => (m.id === localId ? { ...m, id: insertedMeal.id } : m))
        );
      }
    }
  };

  const deleteMeal = async (id: string) => {
    setMeals((prev) => prev.filter((m) => m.id !== id));
    const supabase = createClient();
    if (user && supabase) {
      await supabase.from("meals").delete().eq("id", id).eq("user_id", user.id);
    }
  };

  const addWater = async (amountMl: number, date = getTodayISO()) => {
    const newLog: WaterLog = {
      id: `water-${Date.now()}`,
      logDate: date,
      amountMl,
    };
    setWaterLogs((prev) => [...prev, newLog]);

    const supabase = createClient();
    if (user && supabase) {
      await supabase.from("water_logs").insert({
        user_id: user.id,
        log_date: date,
        amount_ml: amountMl,
      });
    }
  };

  const setTodaySteps = async (steps: number) => {
    setTodayStepsState(steps);
    const today = getTodayISO();
    const weight = profile.weightKg || bodyMetrics[bodyMetrics.length - 1]?.weightKg || 70;
    const supabase = createClient();
    if (user && supabase) {
      const existing = bodyMetrics.find((m) => m.recordedDate === today);
      if (existing) {
        await supabase
          .from("body_metrics")
          .update({ steps })
          .eq("id", existing.id)
          .eq("user_id", user.id);
      } else {
        await supabase.from("body_metrics").insert({
          user_id: user.id,
          recorded_date: today,
          weight_kg: weight,
          steps,
        });
      }
    }
  };

  const addBodyMetric = async (
    weightKg: number,
    date = getTodayISO(),
    steps?: number,
    notes?: string
  ) => {
    const entry: BodyMetric = {
      id: `bm-${Date.now()}`,
      recordedDate: date,
      weightKg,
      steps,
      notes,
    };
    setBodyMetrics((prev) => {
      const filtered = prev.filter((m) => m.recordedDate !== date);
      return [...filtered, entry].sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
    });
    if (date === getTodayISO()) {
      await updateProfile({ weightKg });
    }
    const supabase = createClient();
    if (user && supabase) {
      await supabase.from("body_metrics").insert({
        user_id: user.id,
        recorded_date: date,
        weight_kg: weightKg,
        steps: steps ?? todaySteps,
        notes: notes ?? null,
      });
    }
  };

  const saveWorkoutPlan = async (plan: WorkoutPlan) => {
    setWorkoutPlans((prev) => {
      const exists = prev.some((p) => p.id === plan.id);
      const updated = exists
        ? prev.map((p) => (p.id === plan.id ? plan : p))
        : [plan, ...prev];
      if (plan.isActive) {
        return updated.map((p) => ({ ...p, isActive: p.id === plan.id }));
      }
      return updated;
    });

    const supabase = createClient();
    if (user && supabase) {
      if (plan.isActive) {
        await supabase
          .from("workout_plans")
          .update({ is_active: false })
          .eq("user_id", user.id);
      }

      // Upsert plan and rebuild days/exercises cleanly
      const { data: savedPlan } = await supabase
        .from("workout_plans")
        .upsert({
          id: plan.id.startsWith("plan-") ? undefined : plan.id,
          user_id: user.id,
          name: plan.name,
          description: plan.description ?? null,
          is_active: plan.isActive,
        })
        .select()
        .single();

      if (savedPlan) {
        if (plan.id !== savedPlan.id) {
          setWorkoutPlans((prev) =>
            prev.map((p) => (p.id === plan.id ? { ...p, id: savedPlan.id } : p))
          );
        }
        await supabase.from("workout_days").delete().eq("plan_id", savedPlan.id);
        for (const day of plan.days) {
          const { data: savedDay } = await supabase
            .from("workout_days")
            .insert({
              plan_id: savedPlan.id,
              user_id: user.id,
              day_of_week: day.dayOfWeek,
              title: day.title,
              is_rest_day: day.isRestDay,
              notes: day.notes ?? null,
              completed_at: day.completedAt ?? null,
            })
            .select()
            .single();

          if (savedDay && day.exercises.length > 0) {
            await supabase.from("workout_exercises").insert(
              day.exercises.map((ex, idx) => ({
                workout_day_id: savedDay.id,
                user_id: user.id,
                exercise_slug: ex.exerciseSlug,
                exercise_name: ex.exerciseName,
                order_index: idx,
                sets: ex.sets,
                reps: ex.reps,
                weight_kg: ex.weightKg,
                rest_seconds: ex.restSeconds,
                notes: ex.notes ?? null,
              }))
            );
          }
        }
      }
    }
  };

  const deleteWorkoutPlan = async (planId: string) => {
    setWorkoutPlans((prev) => prev.filter((p) => p.id !== planId));
    const supabase = createClient();
    if (user && supabase && !planId.startsWith("plan-")) {
      await supabase.from("workout_plans").delete().eq("id", planId).eq("user_id", user.id);
    }
  };

  const addWorkoutSession = async (sessionInput: Omit<WorkoutSession, "id">) => {
    const newSession: WorkoutSession = {
      ...sessionInput,
      id: `ws-${Date.now()}`,
    };
    setSessions((prev) => [newSession, ...prev]);

    const supabase = createClient();
    if (user && supabase) {
      const { data: savedSession } = await supabase
        .from("workout_sessions")
        .insert({
          user_id: user.id,
          plan_id: sessionInput.planId && !sessionInput.planId.startsWith("plan-") ? sessionInput.planId : null,
          workout_day_id: sessionInput.workoutDayId && !sessionInput.workoutDayId.startsWith("day-") ? sessionInput.workoutDayId : null,
          title: sessionInput.title,
          started_at: sessionInput.startedAt,
          completed_at: sessionInput.completedAt,
          duration_minutes: sessionInput.durationMinutes,
          total_sets: sessionInput.totalSets,
          total_volume_kg: sessionInput.totalVolumeKg,
          notes: sessionInput.notes ?? null,
        })
        .select()
        .single();

      if (savedSession && sessionInput.sets.length > 0) {
        await supabase.from("workout_sets").insert(
          sessionInput.sets.map((st) => ({
            session_id: savedSession.id,
            user_id: user.id,
            exercise_slug: st.exerciseSlug,
            exercise_name: st.exerciseName,
            set_number: st.setNumber,
            reps_completed: st.repsCompleted,
            weight_kg: st.weightKg,
            is_pr: st.isPr,
            completed: st.completed,
          }))
        );
      }
    }
  };

  const toggleHabitLog = async (habitId: string, date = getTodayISO()) => {
    const existing = habitLogs.find((hl) => hl.habitId === habitId && hl.logDate === date);
    if (existing) {
      const updated = !existing.completed;
      setHabitLogs((prev) =>
        prev.map((hl) => (hl.id === existing.id ? { ...hl, completed: updated } : hl))
      );
      const supabase = createClient();
      if (user && supabase && !existing.id.startsWith("hl-") && !existing.id.startsWith("demo-")) {
        await supabase
          .from("habit_logs")
          .update({ completed: updated })
          .eq("id", existing.id)
          .eq("user_id", user.id);
      }
    } else {
      const newLog: HabitLog = {
        id: `hl-${Date.now()}`,
        habitId,
        logDate: date,
        completed: true,
      };
      setHabitLogs((prev) => [...prev, newLog]);
      const supabase = createClient();
      if (user && supabase) {
        const { data: savedLog } = await supabase
          .from("habit_logs")
          .upsert(
            {
              habit_id: habitId,
              user_id: user.id,
              log_date: date,
              completed: true,
            },
            { onConflict: "habit_id,log_date" }
          )
          .select()
          .single();
        if (savedLog) {
          setHabitLogs((prev) =>
            prev.map((hl) => (hl.id === newLog.id ? { ...hl, id: savedLog.id } : hl))
          );
        }
      }
    }
  };

  const addCustomHabit = async (title: string, targetLabel: string) => {
    const newHabit: DailyHabit = {
      id: `hab-${Date.now()}`,
      title,
      targetLabel,
      isDefault: false,
    };
    setHabits((prev) => [...prev, newHabit]);
    const supabase = createClient();
    if (user && supabase) {
      const { data } = await supabase
        .from("daily_habits")
        .insert({
          user_id: user.id,
          title,
          target_label: targetLabel,
          is_default: false,
        })
        .select()
        .single();
      if (data) {
        setHabits((prev) =>
          prev.map((h) => (h.id === newHabit.id ? { ...h, id: data.id } : h))
        );
      }
    }
  };

  const deleteHabit = async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    const supabase = createClient();
    if (user && supabase && !habitId.startsWith("hab-")) {
      await supabase.from("daily_habits").delete().eq("id", habitId).eq("user_id", user.id);
    }
  };

  const saveMealPlan = async (plan: MealPlan) => {
    setMealPlans((prev) => {
      const exists = prev.some((p) => p.id === plan.id);
      return exists ? prev.map((p) => (p.id === plan.id ? plan : p)) : [plan, ...prev];
    });
    const supabase = createClient();
    if (user && supabase) {
      const { data: saved } = await supabase
        .from("meal_plans")
        .upsert({
          id: plan.id.startsWith("mp-") ? undefined : plan.id,
          user_id: user.id,
          title: plan.title,
          preferences: plan.preferences,
          days: plan.days,
          grocery_list: plan.groceryList,
        })
        .select()
        .single();
      if (saved && plan.id !== saved.id) {
        setMealPlans((prev) =>
          prev.map((p) => (p.id === plan.id ? { ...p, id: saved.id } : p))
        );
      }
    }
  };

  const loadSampleDemo = () => {
    const sample = buildSampleDemoData();
    setMeals(sample.meals);
    setWaterLogs(sample.waterLogs);
    setBodyMetrics(sample.bodyMetrics);
    setSessions(sample.sessions);
    setHabitLogs(sample.habitLogs);
    setWorkoutPlans(sample.workoutPlans);
    setTodayStepsState(8450);
    setIsDemoMode(true);
  };

  const clearDemoAndReset = () => {
    const empty = emptyGuestPayload();
    setMeals(empty.meals);
    setWaterLogs(empty.waterLogs);
    setBodyMetrics(empty.bodyMetrics);
    setSessions(empty.sessions);
    setHabitLogs(empty.habitLogs);
    setWorkoutPlans([createStarterWorkoutPlan()]);
    setTodayStepsState(0);
    setIsDemoMode(false);
  };

  const transferGuestDataToAccount = async (): Promise<boolean> => {
    if (!user) return false;
    const guest = readGuestStorage();
    for (const plan of guest.workoutPlans) {
      await saveWorkoutPlan(plan);
    }
    for (const session of guest.sessions) {
      await addWorkoutSession({
        planId: session.planId,
        workoutDayId: session.workoutDayId,
        title: session.title,
        startedAt: session.startedAt,
        completedAt: session.completedAt,
        durationMinutes: session.durationMinutes,
        totalSets: session.totalSets,
        totalVolumeKg: session.totalVolumeKg,
        notes: session.notes,
        sets: session.sets,
      });
    }
    for (const meal of guest.meals) {
      await addMeal({
        mealType: meal.mealType,
        mealDate: meal.mealDate,
        title: meal.title,
        imageUrl: meal.imageUrl,
        totalCalories: meal.totalCalories,
        totalProteinG: meal.totalProteinG,
        totalCarbsG: meal.totalCarbsG,
        totalFatG: meal.totalFatG,
        totalFibreG: meal.totalFibreG,
        totalSugarG: meal.totalSugarG,
        aiProvider: meal.aiProvider,
        notes: meal.notes,
        items: meal.items,
      });
    }
    for (const mp of guest.mealPlans) {
      await saveMealPlan(mp);
    }
    for (const w of guest.waterLogs) {
      await addWater(w.amountMl, w.logDate);
    }
    for (const bm of guest.bodyMetrics) {
      await addBodyMetric(bm.weightKg, bm.recordedDate, bm.steps, bm.notes);
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    }
    setHasGuestDataToTransfer(false);
    await loadFromSupabase(user);
    return true;
  };

  const signOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    await refreshData();
  };

  return (
    <FitnessContext.Provider
      value={{
        isLoading,
        user,
        isGuest: !user,
        isDemoMode,
        hasGuestDataToTransfer,
        supabaseConfigured,
        profile,
        workoutPlans,
        sessions,
        meals,
        mealPlans,
        habits,
        habitLogs,
        bodyMetrics,
        waterLogs,
        todaySteps,
        updateProfile,
        addMeal,
        deleteMeal,
        addWater,
        setTodaySteps,
        addBodyMetric,
        saveWorkoutPlan,
        deleteWorkoutPlan,
        addWorkoutSession,
        toggleHabitLog,
        addCustomHabit,
        deleteHabit,
        saveMealPlan,
        loadSampleDemo,
        clearDemoAndReset,
        transferGuestDataToAccount,
        signOut,
        refreshData,
      }}
    >
      {children}
    </FitnessContext.Provider>
  );
}

export function useFitness() {
  const ctx = useContext(FitnessContext);
  if (!ctx) {
    throw new Error("useFitness must be used inside FitnessProvider");
  }
  return ctx;
}
