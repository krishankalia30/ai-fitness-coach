"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Camera,
  Dumbbell,
  CalendarPlus,
  ChefHat,
  TrendingUp,
  Droplets,
  Footprints,
  CheckCircle2,
  Circle,
  Flame,
  Sparkles,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { useFitness } from "@/lib/store";
import { getTodayISO, getOffsetDateISO } from "@/data/defaults";
import { CircularProgress } from "@/components/CircularProgress";
import type { DayOfWeek } from "@/types/fitness";

function getTodayDayOfWeek(): DayOfWeek {
  const days: DayOfWeek[] = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  return days[new Date().getDay()];
}

export default function HomeDashboard() {
  const {
    profile,
    meals,
    waterLogs,
    todaySteps,
    setTodaySteps,
    addWater,
    workoutPlans,
    sessions,
    habits,
    habitLogs,
    toggleHabitLog,
    isDemoMode,
    loadSampleDemo,
    clearDemoAndReset,
    isGuest,
  } = useFitness();

  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsInput, setStepsInput] = useState(String(todaySteps));

  const todayISO = getTodayISO();
  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // Nutrition totals for today
  const todayMeals = useMemo(
    () => meals.filter((m) => m.mealDate === todayISO),
    [meals, todayISO]
  );

  const consumedCalories = todayMeals.reduce((acc, m) => acc + m.totalCalories, 0);
  const consumedProtein = todayMeals.reduce((acc, m) => acc + m.totalProteinG, 0);
  const consumedCarbs = todayMeals.reduce((acc, m) => acc + m.totalCarbsG, 0);
  const consumedFat = todayMeals.reduce((acc, m) => acc + m.totalFatG, 0);
  const caloriesRemaining = Math.max(0, profile.dailyCalorieTarget - consumedCalories);

  const todayWaterMl = useMemo(
    () =>
      waterLogs
        .filter((w) => w.logDate === todayISO)
        .reduce((acc, w) => acc + w.amountMl, 0),
    [waterLogs, todayISO]
  );

  // Today's workout from active plan
  const activePlan = workoutPlans.find((p) => p.isActive) || workoutPlans[0];
  const todayDayName = getTodayDayOfWeek();
  const todayWorkoutDay = activePlan?.days.find((d) => d.dayOfWeek === todayDayName);
  const completedTodaySession = sessions.some(
    (s) => s.completedAt.slice(0, 10) === todayISO
  );

  // Habits for today
  const completedHabitIds = new Set(
    habitLogs
      .filter((hl) => hl.logDate === todayISO && hl.completed)
      .map((hl) => hl.habitId)
  );
  const habitCompletionPct =
    habits.length > 0 ? Math.round((completedHabitIds.size / habits.length) * 100) : 0;

  // Weekly activity chart data (last 7 days)
  const weeklyChartData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateISO = getOffsetDateISO(6 - i);
      const dayLabel = new Date(dateISO + "T12:00:00").toLocaleDateString("en-US", {
        weekday: "short",
      });
      const daySessions = sessions.filter((s) => s.startedAt.slice(0, 10) === dateISO);
      const workoutMins = daySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
      const dayCalories = meals
        .filter((m) => m.mealDate === dateISO)
        .reduce((acc, m) => acc + m.totalCalories, 0);
      return {
        day: dayLabel,
        minutes: workoutMins,
        calories: dayCalories,
      };
    });
  }, [sessions, meals]);

  const hasAnyData =
    meals.length > 0 || sessions.length > 0 || waterLogs.length > 0 || workoutPlans.length > 0;

  const quickActions = [
    {
      title: "Analyze a Meal",
      subtitle: "AI food photo scan",
      href: "/nutrition",
      icon: Camera,
      accent: "text-[#9271FF] bg-[#9271FF]/15 border-[#9271FF]/30",
    },
    {
      title: "Start Workout",
      subtitle: "Log sets & rest timer",
      href: "/workouts/track",
      icon: Dumbbell,
      accent: "text-[#B8F36B] bg-[#B8F36B]/15 border-[#B8F36B]/30",
    },
    {
      title: "Create Workout Plan",
      subtitle: "Weekly split builder",
      href: "/workouts?tab=planner",
      icon: CalendarPlus,
      accent: "text-sky-400 bg-sky-400/15 border-sky-400/30",
    },
    {
      title: "Prepare Meals",
      subtitle: "AI meal & grocery list",
      href: "/nutrition?tab=meal-prep",
      icon: ChefHat,
      accent: "text-amber-400 bg-amber-400/15 border-amber-400/30",
    },
    {
      title: "View Progress",
      subtitle: "Charts & PDF reports",
      href: "/progress",
      icon: TrendingUp,
      accent: "text-emerald-400 bg-emerald-400/15 border-emerald-400/30",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B8F36B]">
            {formattedDate}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Welcome back, {profile.fullName}
          </h1>
          <p className="text-sm text-[#92949F] mt-0.5">
            {isGuest
              ? "Guest Mode active — your data is saved locally on this device."
              : "Your Personal AI Fitness Partner is synced and ready."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isDemoMode ? (
            <button
              onClick={loadSampleDemo}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#202127] hover:bg-[#2A2C35] border border-[#2F323E] text-xs font-semibold text-[#cbbcff] transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#9271FF]" />
              Load Sample Demo
            </button>
          ) : (
            <button
              onClick={clearDemoAndReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#9271FF]/20 border border-[#9271FF]/40 text-xs font-semibold text-white hover:bg-[#9271FF]/30 transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9271FF]" />
              Exit Sample Demo
            </button>
          )}
          <Link
            href="/workouts/form-coach"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold hover:brightness-105 transition"
          >
            <Camera className="w-3.5 h-3.5" />
            AI Form Coach
          </Link>
        </div>
      </div>

      {!hasAnyData && (
        <div className="p-4 rounded-2xl bg-[#17181D] border border-[#262832] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-[#92949F]">
            <span className="text-white font-semibold">Fresh workspace:</span> Start by analyzing a meal photo, building a workout plan, or click{" "}
            <strong className="text-[#9271FF]">Load Sample Demo</strong> to preview populated charts.
          </div>
        </div>
      )}

      {/* Quick Action Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {quickActions.map((action, idx) => {
          const Icon = action.icon;
          return (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <Link
                href={action.href}
                className="block h-full p-4 rounded-2xl bg-[#202127] hover:bg-[#262830] border border-[#2A2C36] transition group"
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3 ${action.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-sm font-semibold text-white group-hover:text-[#B8F36B] transition-colors">
                  {action.title}
                </div>
                <div className="text-xs text-[#92949F] mt-0.5">{action.subtitle}</div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Main Metrics Grid: Calories + Macros + Hydration/Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Calorie Ring Card */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#B8F36B]" /> Daily Calories
              </h2>
              <p className="text-xs text-[#92949F]">Target: {profile.dailyCalorieTarget} kcal</p>
            </div>
            <Link href="/nutrition" className="text-xs font-semibold text-[#B8F36B] hover:underline">
              Log Meal
            </Link>
          </div>

          <div className="flex items-center justify-around gap-4 my-2">
            <CircularProgress
              value={consumedCalories}
              max={profile.dailyCalorieTarget}
              size={140}
              strokeWidth={12}
              color="#B8F36B"
            >
              <span className="text-2xl font-extrabold text-white">{caloriesRemaining}</span>
              <span className="text-[11px] text-[#92949F]">kcal left</span>
            </CircularProgress>

            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs text-[#92949F]">Consumed</div>
                <div className="text-lg font-bold text-white">{consumedCalories} kcal</div>
              </div>
              <div>
                <div className="text-xs text-[#92949F]">Daily Target</div>
                <div className="text-base font-semibold text-[#B8F36B]">
                  {profile.dailyCalorieTarget} kcal
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Macros Ring Card */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-white">Macronutrients</h2>
              <p className="text-xs text-[#92949F]">Today&apos;s protein, carbs &amp; fat</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="flex flex-col items-center">
              <CircularProgress
                value={consumedProtein}
                max={profile.dailyProteinTarget}
                size={88}
                strokeWidth={8}
                color="#B8F36B"
                label={`${Math.round(consumedProtein)}g`}
                sublabel={`/ ${profile.dailyProteinTarget}g`}
              />
              <span className="text-xs font-semibold text-white mt-2">Protein</span>
            </div>

            <div className="flex flex-col items-center">
              <CircularProgress
                value={consumedCarbs}
                max={profile.dailyCarbsTarget}
                size={88}
                strokeWidth={8}
                color="#9271FF"
                label={`${Math.round(consumedCarbs)}g`}
                sublabel={`/ ${profile.dailyCarbsTarget}g`}
              />
              <span className="text-xs font-semibold text-white mt-2">Carbs</span>
            </div>

            <div className="flex flex-col items-center">
              <CircularProgress
                value={consumedFat}
                max={profile.dailyFatTarget}
                size={88}
                strokeWidth={8}
                color="#F59E0B"
                label={`${Math.round(consumedFat)}g`}
                sublabel={`/ ${profile.dailyFatTarget}g`}
              />
              <span className="text-xs font-semibold text-white mt-2">Fat</span>
            </div>
          </div>
        </div>

        {/* Water & Steps Card */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between space-y-4">
          {/* Water */}
          <div className="p-3.5 rounded-2xl bg-[#202127] border border-[#2A2C35] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-sky-400" />
                <span className="text-sm font-semibold text-white">Water Intake</span>
              </div>
              <span className="text-xs font-bold text-sky-400">
                {todayWaterMl} / {profile.dailyWaterTargetMl} ml
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#14151A] overflow-hidden">
              <div
                className="h-full bg-sky-400 rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, (todayWaterMl / profile.dailyWaterTargetMl) * 100)}%`,
                }}
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => addWater(250)}
                className="flex-1 py-1.5 rounded-lg bg-[#17181D] hover:bg-[#2A2C36] text-xs font-semibold text-white border border-[#2D303B] transition"
              >
                +250 ml
              </button>
              <button
                onClick={() => addWater(500)}
                className="flex-1 py-1.5 rounded-lg bg-[#17181D] hover:bg-[#2A2C36] text-xs font-semibold text-white border border-[#2D303B] transition"
              >
                +500 ml
              </button>
            </div>
          </div>

          {/* Steps */}
          <div className="p-3.5 rounded-2xl bg-[#202127] border border-[#2A2C35] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Footprints className="w-4 h-4 text-[#B8F36B]" />
                <span className="text-sm font-semibold text-white">Daily Steps</span>
              </div>
              <button
                onClick={() => {
                  setStepsInput(String(todaySteps));
                  setEditingSteps((v) => !v);
                }}
                className="text-xs text-[#92949F] hover:text-white"
              >
                {editingSteps ? "Cancel" : "Update"}
              </button>
            </div>

            {editingSteps ? (
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-xs text-white"
                />
                <button
                  onClick={() => {
                    setTodaySteps(Math.max(0, parseInt(stepsInput || "0", 10)));
                    setEditingSteps(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#B8F36B] text-[#101114] text-xs font-bold"
                >
                  Save
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-xl font-bold text-white">
                    {todaySteps.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#92949F]">
                    / {profile.dailyStepsTarget.toLocaleString()} steps
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#14151A] overflow-hidden">
                  <div
                    className="h-full bg-[#B8F36B] rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (todaySteps / profile.dailyStepsTarget) * 100)}%`,
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Today's Workout + Habit Checklist + Weekly Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Today's Workout */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Today&apos;s Workout</h2>
              <p className="text-xs text-[#92949F]">{todayDayName}</p>
            </div>
            <span
              className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                completedTodaySession
                  ? "bg-[#B8F36B]/20 text-[#B8F36B]"
                  : "bg-[#202127] text-[#92949F]"
              }`}
            >
              {completedTodaySession ? "Completed" : "Pending"}
            </span>
          </div>

          {todayWorkoutDay ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[#202127] border border-[#2A2C35]">
                <div className="text-sm font-bold text-white">{todayWorkoutDay.title}</div>
                <div className="text-xs text-[#92949F] mt-0.5">
                  {todayWorkoutDay.isRestDay
                    ? "Scheduled Rest & Recovery Day"
                    : `${todayWorkoutDay.exercises.length} exercises planned`}
                </div>
              </div>

              {!todayWorkoutDay.isRestDay && todayWorkoutDay.exercises.length > 0 && (
                <ul className="space-y-2">
                  {todayWorkoutDay.exercises.slice(0, 4).map((ex) => (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[#202127]/60"
                    >
                      <span className="text-white font-medium truncate">{ex.exerciseName}</span>
                      <span className="text-[#92949F] shrink-0">
                        {ex.sets} × {ex.reps}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <Link
                href="/workouts/track"
                className="w-full py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold flex items-center justify-center gap-2 hover:brightness-105 transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {completedTodaySession ? "Log Another Session" : "Start Workout"}
              </Link>
            </div>
          ) : (
            <div className="py-6 text-center space-y-3">
              <p className="text-xs text-[#92949F]">
                No active workout plan yet. Build a personalized weekly routine in seconds.
              </p>
              <Link
                href="/workouts?tab=planner"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
              >
                Create Workout Plan
              </Link>
            </div>
          )}
        </div>

        {/* Daily Habit Checklist */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Daily Habits</h2>
              <p className="text-xs text-[#92949F]">
                {completedHabitIds.size} of {habits.length} completed ({habitCompletionPct}%)
              </p>
            </div>
            <Link href="/progress?tab=habits" className="text-xs font-semibold text-[#9271FF] hover:underline">
              Manage
            </Link>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {habits.map((habit) => {
              const done = completedHabitIds.has(habit.id);
              return (
                <button
                  key={habit.id}
                  onClick={() => toggleHabitLog(habit.id, todayISO)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition ${
                    done
                      ? "bg-[#B8F36B]/10 border-[#B8F36B]/30"
                      : "bg-[#202127] border-[#2A2C35] hover:border-[#3A3D4A]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-[#B8F36B] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#92949F] shrink-0" />
                    )}
                    <span
                      className={`text-xs font-medium truncate ${
                        done ? "text-white line-through opacity-80" : "text-white"
                      }`}
                    >
                      {habit.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#92949F] shrink-0 ml-2">
                    {habit.targetLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weekly Activity Chart */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between">
          <div className="mb-3">
            <h2 className="text-base font-bold text-white">Weekly Activity</h2>
            <p className="text-xs text-[#92949F]">Workout minutes over the last 7 days</p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#24262F" vertical={false} />
                <XAxis dataKey="day" stroke="#92949F" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#92949F" fontSize={11} tickLine={false} axisLine={false} width={30} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#202127",
                    borderColor: "#323542",
                    borderRadius: "12px",
                    color: "#fff",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="minutes" name="Workout (min)" fill="#B8F36B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
