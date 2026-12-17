"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  TrendingUp,
  Scale,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  FileText,
  Download,
  Share2,
  Mail,
  MessageCircle,
  Flame,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import { useFitness } from "@/lib/store";
import { getOffsetDateISO, getTodayISO } from "@/data/defaults";
import {
  buildMealPlanPdf,
  buildMonthlyFitnessPdf,
  buildWeeklyWorkoutPdf,
  sharePdfDocument,
} from "@/lib/pdf-export";

type RangeOption = "7d" | "30d" | "90d" | "all";

function ProgressContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "habits" ? "habits" : "analytics";
  const [activeTab, setActiveTab] = useState<"analytics" | "habits" | "reports">(initialTab);
  const [range, setRange] = useState<RangeOption>("30d");

  const {
    profile,
    bodyMetrics,
    addBodyMetric,
    sessions,
    meals,
    waterLogs,
    workoutPlans,
    mealPlans,
    habits,
    habitLogs,
    toggleHabitLog,
    addCustomHabit,
    deleteHabit,
  } = useFitness();

  const [weightInput, setWeightInput] = useState(String(profile.weightKg || 75));
  const [habitDate, setHabitDate] = useState(getTodayISO());
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [newHabitTarget, setNewHabitTarget] = useState("Daily");
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const cutoffISO = useMemo(() => {
    if (range === "7d") return getOffsetDateISO(7);
    if (range === "30d") return getOffsetDateISO(30);
    if (range === "90d") return getOffsetDateISO(90);
    return "1970-01-01";
  }, [range]);

  const filteredWeights = useMemo(
    () =>
      bodyMetrics
        .filter((m) => m.recordedDate >= cutoffISO)
        .map((m) => ({
          date: m.recordedDate.slice(5),
          weight: m.weightKg,
        })),
    [bodyMetrics, cutoffISO]
  );

  const filteredSessions = useMemo(
    () => sessions.filter((s) => s.startedAt.slice(0, 10) >= cutoffISO),
    [sessions, cutoffISO]
  );

  const calorieHistory = useMemo(() => {
    const byDate = new Map<string, { calories: number; protein: number }>();
    meals
      .filter((m) => m.mealDate >= cutoffISO)
      .forEach((m) => {
        const cur = byDate.get(m.mealDate) || { calories: 0, protein: 0 };
        byDate.set(m.mealDate, {
          calories: cur.calories + m.totalCalories,
          protein: cur.protein + m.totalProteinG,
        });
      });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, val]) => ({
        date: date.slice(5),
        calories: val.calories,
        protein: Math.round(val.protein),
      }));
  }, [meals, cutoffISO]);

  const workoutChartData = useMemo(() => {
    return filteredSessions
      .slice()
      .reverse()
      .map((s) => ({
        date: s.startedAt.slice(5, 10),
        volume: s.totalVolumeKg,
        sets: s.totalSets,
      }));
  }, [filteredSessions]);

  const totalWaterInRange = useMemo(
    () =>
      waterLogs
        .filter((w) => w.logDate >= cutoffISO)
        .reduce((acc, w) => acc + w.amountMl, 0),
    [waterLogs, cutoffISO]
  );

  // Habit streak & completion for selected date
  const completedIdsForDate = new Set(
    habitLogs
      .filter((hl) => hl.logDate === habitDate && hl.completed)
      .map((hl) => hl.habitId)
  );
  const habitPct =
    habits.length > 0 ? Math.round((completedIdsForDate.size / habits.length) * 100) : 0;

  const getHabitStreak = (habitId: string) => {
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const d = getOffsetDateISO(i);
      const done = habitLogs.some(
        (hl) => hl.habitId === habitId && hl.logDate === d && hl.completed
      );
      if (done) streak += 1;
      else if (i > 0) break;
    }
    return streak;
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (!val || val <= 0) return;
    await addBodyMetric(val, getTodayISO());
  };

  const handleAddHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    await addCustomHabit(newHabitTitle.trim(), newHabitTarget.trim() || "Daily");
    setNewHabitTitle("");
  };

  const activeWorkoutPlan = workoutPlans.find((p) => p.isActive) || workoutPlans[0];
  const latestMealPlan = mealPlans[0];

  const handleExportPdf = async (
    kind: "weekly" | "monthly" | "meal",
    action: "download" | "share"
  ) => {
    let built: { doc: ReturnType<typeof buildWeeklyWorkoutPdf>["doc"]; filename: string };
    let title = "";
    if (kind === "weekly") {
      if (!activeWorkoutPlan) return;
      built = buildWeeklyWorkoutPdf(profile, activeWorkoutPlan);
      title = "Weekly Workout Plan";
    } else if (kind === "monthly") {
      built = buildMonthlyFitnessPdf({
        profile,
        sessions,
        bodyMetrics,
        meals,
        habits,
        habitLogs,
      });
      title = "Monthly Fitness Report";
    } else {
      if (!latestMealPlan) return;
      built = buildMealPlanPdf(profile, latestMealPlan);
      title = "Weekly Meal Plan";
    }

    if (action === "download") {
      built.doc.save(built.filename);
      setShareStatus(`Downloaded ${built.filename}`);
    } else {
      const result = await sharePdfDocument(built.doc, built.filename, title);
      setShareStatus(
        result === "shared"
          ? "Shared via device share sheet!"
          : `Native file share not supported on this browser — downloaded ${built.filename} instead.`
      );
    }
  };

  const buildShareText = () => {
    const planSummary = activeWorkoutPlan
      ? activeWorkoutPlan.days
          .map((d) => `${d.dayOfWeek}: ${d.title}`)
          .join("\n")
      : "No active workout plan";
    return `AI Fitness Coach — ${profile.fullName}'s Weekly Schedule\n\n${planSummary}\n\nSessions Completed: ${sessions.length}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Progress, Habits &amp; Reports</h1>
          <p className="text-sm text-[#92949F]">
            Track body weight, training volume, nutrition consistency, daily habits, and export PDFs.
          </p>
        </div>

        <div className="flex gap-1.5 p-1 rounded-xl bg-[#17181D] border border-[#24262F] w-fit">
          {(["7d", "30d", "90d", "all"] as RangeOption[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${
                range === r ? "bg-[#B8F36B] text-[#101114]" : "text-[#92949F]"
              }`}
            >
              {r === "all" ? "All" : r}
            </button>
          ))}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-[#17181D] border border-[#24262F] w-fit">
        <button
          onClick={() => setActiveTab("analytics")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "analytics"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <TrendingUp className="w-4 h-4" /> Progress Analytics
        </button>
        <button
          onClick={() => setActiveTab("habits")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "habits"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" /> Daily Habits
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "reports"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <FileText className="w-4 h-4" /> PDF Export &amp; Share
        </button>
      </div>

      {/* TAB 1: ANALYTICS */}
      {activeTab === "analytics" && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#17181D] border border-[#24262F] rounded-2xl p-4">
              <div className="text-xs text-[#92949F]">Workouts Completed</div>
              <div className="text-2xl font-bold text-[#B8F36B] mt-1">
                {filteredSessions.length}
              </div>
            </div>
            <div className="bg-[#17181D] border border-[#24262F] rounded-2xl p-4">
              <div className="text-xs text-[#92949F]">Total Volume</div>
              <div className="text-2xl font-bold text-white mt-1">
                {filteredSessions
                  .reduce((a, s) => a + s.totalVolumeKg, 0)
                  .toLocaleString()}{" "}
                <span className="text-xs font-normal text-[#92949F]">
                  {profile.unitPreference}
                </span>
              </div>
            </div>
            <div className="bg-[#17181D] border border-[#24262F] rounded-2xl p-4">
              <div className="text-xs text-[#92949F]">Water Logged</div>
              <div className="text-2xl font-bold text-sky-400 mt-1">
                {(totalWaterInRange / 1000).toFixed(1)} L
              </div>
            </div>
            <div className="bg-[#17181D] border border-[#24262F] rounded-2xl p-4">
              <div className="text-xs text-[#92949F]">Latest Weight</div>
              <div className="text-2xl font-bold text-[#9271FF] mt-1">
                {bodyMetrics[bodyMetrics.length - 1]?.weightKg ?? profile.weightKg ?? "—"}
                {(bodyMetrics.length > 0 || profile.weightKg) && (
                  <span className="text-xs font-normal text-[#92949F] ml-1">
                    {profile.unitPreference}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Body Weight Logger + Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#B8F36B]" /> Weight Progression
                </h2>
                <form onSubmit={handleLogWeight} className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-24 px-3 py-1.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
                  >
                    Log
                  </button>
                </form>
              </div>
              <div className="h-60">
                {filteredWeights.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#92949F]">
                    Log your body weight above to start tracking your trend.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredWeights}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#24262F" vertical={false} />
                      <XAxis dataKey="date" stroke="#92949F" fontSize={11} />
                      <YAxis stroke="#92949F" fontSize={11} domain={["auto", "auto"]} width={35} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#202127",
                          borderColor: "#323542",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="#B8F36B"
                        strokeWidth={2.5}
                        dot={{ fill: "#B8F36B", r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Workout Volume Chart */}
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
              <h2 className="text-base font-bold text-white">Training Volume History</h2>
              <div className="h-60">
                {workoutChartData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#92949F]">
                    Complete a workout session to see your training volume chart.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={workoutChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#24262F" vertical={false} />
                      <XAxis dataKey="date" stroke="#92949F" fontSize={11} />
                      <YAxis stroke="#92949F" fontSize={11} width={40} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#202127",
                          borderColor: "#323542",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="volume" name="Volume" fill="#9271FF" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Calorie & Protein History */}
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
            <h2 className="text-base font-bold text-white">Calorie &amp; Protein Consistency</h2>
            <div className="h-60">
              {calorieHistory.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[#92949F]">
                  Log meals in the Nutrition tab to visualize calorie and protein trends.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={calorieHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#24262F" vertical={false} />
                    <XAxis dataKey="date" stroke="#92949F" fontSize={11} />
                    <YAxis stroke="#92949F" fontSize={11} width={45} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#202127",
                        borderColor: "#323542",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="calories"
                      stroke="#B8F36B"
                      fill="#B8F36B"
                      fillOpacity={0.18}
                    />
                    <Area
                      type="monotone"
                      dataKey="protein"
                      stroke="#9271FF"
                      fill="#9271FF"
                      fillOpacity={0.18}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DAILY HABITS */}
      {activeTab === "habits" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  Daily Habit Checklist ({habitPct}%)
                </h2>
                <p className="text-xs text-[#92949F]">
                  Review or check off habits for any date
                </p>
              </div>
              <input
                type="date"
                value={habitDate}
                onChange={(e) => setHabitDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
              />
            </div>

            <div className="space-y-2.5">
              {habits.map((h) => {
                const done = completedIdsForDate.has(h.id);
                const streak = getHabitStreak(h.id);
                return (
                  <div
                    key={h.id}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border transition ${
                      done
                        ? "bg-[#B8F36B]/10 border-[#B8F36B]/30"
                        : "bg-[#202127] border-[#2A2C35]"
                    }`}
                  >
                    <button
                      onClick={() => toggleHabitLog(h.id, habitDate)}
                      className="flex items-center gap-3 flex-1 text-left"
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#B8F36B] shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-[#92949F] shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-semibold text-white">{h.title}</div>
                        <div className="text-xs text-[#92949F]">{h.targetLabel}</div>
                      </div>
                    </button>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9271FF]">
                        <Flame className="w-3.5 h-3.5" /> {streak}d
                      </span>
                      {!h.isDefault && (
                        <button
                          onClick={() => deleteHabit(h.id)}
                          className="p-1.5 rounded-lg text-[#92949F] hover:text-red-400"
                          aria-label="Delete habit"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4 h-fit">
            <h3 className="text-base font-bold text-white">Add Custom Habit</h3>
            <form onSubmit={handleAddHabit} className="space-y-3 text-xs">
              <div>
                <label className="text-[#92949F] block mb-1">Habit Name</label>
                <input
                  type="text"
                  required
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  placeholder="e.g. Creatine 5g daily"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                />
              </div>
              <div>
                <label className="text-[#92949F] block mb-1">Daily Target</label>
                <input
                  type="text"
                  value={newHabitTarget}
                  onChange={(e) => setNewHabitTarget(e.target.value)}
                  placeholder="e.g. Morning"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] font-bold flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Habit
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: PDF EXPORT & SHARING */}
      {activeTab === "reports" && (
        <div className="space-y-5">
          {shareStatus && (
            <div className="p-3.5 rounded-2xl bg-[#B8F36B]/15 border border-[#B8F36B]/35 text-xs font-semibold text-[#B8F36B]">
              {shareStatus}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Weekly Workout PDF */}
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#B8F36B]/15 text-[#B8F36B] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Weekly Workout PDF</h3>
                <p className="text-xs text-[#92949F]">
                  Includes athlete name, Mon–Sun schedule, exercises, sets, reps, weights, and notes.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={!activeWorkoutPlan}
                  onClick={() => handleExportPdf("weekly", "download")}
                  className="flex-1 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  disabled={!activeWorkoutPlan}
                  onClick={() => handleExportPdf("weekly", "share")}
                  className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white disabled:opacity-40"
                  aria-label="Share Weekly Workout PDF"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Monthly Fitness PDF */}
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-[#9271FF]/15 text-[#9271FF] flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Monthly Fitness PDF</h3>
                <p className="text-xs text-[#92949F]">
                  Includes completed workouts, volume, weight progression, nutrition overview, and habits.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleExportPdf("monthly", "download")}
                  className="flex-1 py-2.5 rounded-xl bg-[#9271FF] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  onClick={() => handleExportPdf("monthly", "share")}
                  className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white"
                  aria-label="Share Monthly Report PDF"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Meal Plan PDF */}
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-400 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-white">Meal Plan PDF</h3>
                <p className="text-xs text-[#92949F]">
                  Includes weekly meals, ingredients, portion sizes, macros, and grocery checklist.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  disabled={!latestMealPlan}
                  onClick={() => handleExportPdf("meal", "download")}
                  className="flex-1 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  disabled={!latestMealPlan}
                  onClick={() => handleExportPdf("meal", "share")}
                  className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white disabled:opacity-40"
                  aria-label="Share Meal Plan PDF"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Direct WhatsApp & Email Sharing */}
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-white">Share Workout Schedule</h3>
              <p className="text-xs text-[#92949F]">
                Send your weekly schedule directly via WhatsApp or Email.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(buildShareText())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent("My AI Fitness Coach Weekly Schedule")}&body=${encodeURIComponent(buildShareText())}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-bold text-white hover:bg-[#2A2C36]"
              >
                <Mail className="w-4 h-4" /> Email
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProgressPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#92949F]">Loading progress...</div>}>
      <ProgressContent />
    </Suspense>
  );
}
