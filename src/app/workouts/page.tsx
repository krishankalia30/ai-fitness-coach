"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  Dumbbell,
  Calendar,
  Camera,
  Play,
  Plus,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { EXERCISES, MUSCLE_CATEGORIES } from "@/data/exercises";
import { createStarterWorkoutPlan } from "@/data/defaults";
import { useFitness } from "@/lib/store";
import type {
  DayOfWeek,
  DifficultyLevel,
  MuscleCategory,
  WorkoutDay,
  WorkoutExerciseItem,
  WorkoutPlan,
} from "@/types/fitness";

function WorkoutsContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "planner" ? "planner" : "library";
  const [activeTab, setActiveTab] = useState<"library" | "planner">(initialTab);

  // Library filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MuscleCategory | "All">("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | "All">("All");
  const [selectedEquipment, setSelectedEquipment] = useState<string>("All");

  // Planner state
  const { workoutPlans, saveWorkoutPlan, deleteWorkoutPlan, profile } = useFitness();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<DayOfWeek>("Monday");
  const [newPlanName, setNewPlanName] = useState("");
  const [addingExerciseSlug, setAddingExerciseSlug] = useState(EXERCISES[0].slug);

  const equipmentOptions = useMemo(() => {
    const set = new Set<string>();
    EXERCISES.forEach((e) => set.add(e.equipment));
    return ["All", ...Array.from(set)];
  }, []);

  const filteredExercises = useMemo(() => {
    return EXERCISES.filter((ex) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.targetMuscle.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === "All" || ex.category === selectedCategory;
      const matchesDifficulty =
        selectedDifficulty === "All" || ex.difficulty === selectedDifficulty;
      const matchesEquipment = selectedEquipment === "All" || ex.equipment === selectedEquipment;
      return matchesSearch && matchesCategory && matchesDifficulty && matchesEquipment;
    });
  }, [searchQuery, selectedCategory, selectedDifficulty, selectedEquipment]);

  const activePlan: WorkoutPlan | undefined =
    workoutPlans.find((p) => p.id === selectedPlanId) ||
    workoutPlans.find((p) => p.isActive) ||
    workoutPlans[0];

  const currentDay: WorkoutDay | undefined = activePlan?.days.find(
    (d) => d.dayOfWeek === selectedDayOfWeek
  );

  const handleCreatePlan = async () => {
    const starter = createStarterWorkoutPlan();
    const plan: WorkoutPlan = {
      ...starter,
      id: `plan-${Date.now()}`,
      name: newPlanName.trim() || `Custom Plan ${workoutPlans.length + 1}`,
      isActive: true,
    };
    await saveWorkoutPlan(plan);
    setSelectedPlanId(plan.id);
    setNewPlanName("");
  };

  const handleDuplicatePlan = async () => {
    if (!activePlan) return;
    const copy: WorkoutPlan = {
      ...activePlan,
      id: `plan-${Date.now()}`,
      name: `${activePlan.name} (Copy)`,
      isActive: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      days: activePlan.days.map((d) => ({
        ...d,
        id: `day-${Date.now()}-${d.dayOfWeek}`,
        exercises: d.exercises.map((ex, i) => ({
          ...ex,
          id: `we-${Date.now()}-${i}`,
        })),
      })),
    };
    await saveWorkoutPlan(copy);
    setSelectedPlanId(copy.id);
  };

  const updateCurrentDay = async (patch: Partial<WorkoutDay>) => {
    if (!activePlan || !currentDay) return;
    const updated: WorkoutPlan = {
      ...activePlan,
      updatedAt: new Date().toISOString(),
      days: activePlan.days.map((d) =>
        d.dayOfWeek === selectedDayOfWeek ? { ...d, ...patch } : d
      ),
    };
    await saveWorkoutPlan(updated);
  };

  const handleAddExerciseToDay = async () => {
    if (!currentDay) return;
    const ex = EXERCISES.find((e) => e.slug === addingExerciseSlug);
    if (!ex) return;
    const newItem: WorkoutExerciseItem = {
      id: `we-${crypto.randomUUID()}`,
      exerciseSlug: ex.slug,
      exerciseName: ex.name,
      sets: ex.recommendedSets,
      reps: ex.recommendedReps,
      weightKg: 0,
      restSeconds: ex.restSeconds,
    };
    await updateCurrentDay({
      isRestDay: false,
      exercises: [...currentDay.exercises, newItem],
    });
  };

  const moveExercise = async (index: number, direction: -1 | 1) => {
    if (!currentDay) return;
    const target = index + direction;
    if (target < 0 || target >= currentDay.exercises.length) return;
    const next = [...currentDay.exercises];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    await updateCurrentDay({ exercises: next });
  };

  const updateExerciseField = async (
    id: string,
    field: keyof WorkoutExerciseItem,
    value: string | number
  ) => {
    if (!currentDay) return;
    await updateCurrentDay({
      exercises: currentDay.exercises.map((ex) =>
        ex.id === id ? { ...ex, [field]: value } : ex
      ),
    });
  };

  const removeExercise = async (id: string) => {
    if (!currentDay) return;
    await updateCurrentDay({
      exercises: currentDay.exercises.filter((ex) => ex.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Workouts &amp; Training</h1>
          <p className="text-sm text-[#92949F]">
            Explore 40+ exercises, build weekly splits, log sessions, or analyze your form.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/workouts/track"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold hover:brightness-105 transition"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Start Workout
          </Link>
          <Link
            href="/workouts/form-coach"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#9271FF]/20 border border-[#9271FF]/40 text-[#d8cbff] text-xs font-bold hover:bg-[#9271FF]/30 transition"
          >
            <Camera className="w-3.5 h-3.5 text-[#9271FF]" /> AI Form Coach
          </Link>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex gap-2 p-1.5 rounded-2xl bg-[#17181D] border border-[#24262F] w-fit">
        <button
          onClick={() => setActiveTab("library")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "library"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <Dumbbell className="w-4 h-4" /> Exercise Library ({EXERCISES.length})
        </button>
        <button
          onClick={() => setActiveTab("planner")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === "planner"
              ? "bg-[#B8F36B] text-[#101114]"
              : "text-[#92949F] hover:text-white"
          }`}
        >
          <Calendar className="w-4 h-4" /> Workout Planner ({workoutPlans.length})
        </button>
      </div>

      {/* TAB 1: EXERCISE LIBRARY */}
      {activeTab === "library" && (
        <div className="space-y-5">
          {/* Search & Filters */}
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative md:col-span-2">
                <Search className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exercises or target muscles..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white placeholder-[#686B78] focus:outline-none focus:border-[#B8F36B]"
                />
              </div>

              <select
                value={selectedDifficulty}
                onChange={(e) =>
                  setSelectedDifficulty(e.target.value as DifficultyLevel | "All")
                }
                className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
              >
                <option value="All">All Difficulties</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>

              <select
                value={selectedEquipment}
                onChange={(e) => setSelectedEquipment(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
              >
                {equipmentOptions.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq === "All" ? "All Equipment" : eq}
                  </option>
                ))}
              </select>
            </div>

            {/* Muscle Group Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory("All")}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  selectedCategory === "All"
                    ? "bg-[#B8F36B] text-[#101114]"
                    : "bg-[#202127] text-[#92949F] hover:text-white"
                }`}
              >
                All Muscles
              </button>
              {MUSCLE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    selectedCategory === cat
                      ? "bg-[#B8F36B] text-[#101114]"
                      : "bg-[#202127] text-[#92949F] hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Exercise Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredExercises.map((ex) => (
              <Link
                key={ex.id}
                href={`/workouts/exercises/${ex.slug}`}
                className="bg-[#17181D] hover:bg-[#1E2028] border border-[#24262F] hover:border-[#B8F36B]/40 rounded-2xl p-5 flex flex-col justify-between transition group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#B8F36B]/15 text-[#B8F36B]">
                      {ex.category}
                    </span>
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#202127] text-[#92949F]">
                      {ex.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-[#B8F36B] transition-colors">
                    {ex.name}
                  </h3>
                  <p className="text-xs text-[#92949F] line-clamp-1">{ex.targetMuscle}</p>
                </div>

                <div className="pt-4 mt-4 border-t border-[#24262F] flex items-center justify-between text-xs text-[#92949F]">
                  <span>
                    {ex.recommendedSets} sets × {ex.recommendedReps}
                  </span>
                  <span className="inline-flex items-center gap-1 text-white font-semibold group-hover:text-[#B8F36B]">
                    Details <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAL WORKOUT PLANNER */}
      {activeTab === "planner" && (
        <div className="space-y-5">
          {/* Plan Selector & Actions */}
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2.5">
              {workoutPlans.map((pl) => (
                <button
                  key={pl.id}
                  onClick={() => setSelectedPlanId(pl.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    activePlan?.id === pl.id
                      ? "bg-[#B8F36B]/15 border-[#B8F36B] text-[#B8F36B]"
                      : "bg-[#202127] border-[#2D303B] text-[#92949F] hover:text-white"
                  }`}
                >
                  {pl.name} {pl.isActive && "• Active"}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="New plan name..."
                className="px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white w-40"
              />
              <button
                onClick={handleCreatePlan}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> New Plan
              </button>
              {activePlan && (
                <>
                  <button
                    onClick={handleDuplicatePlan}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white hover:bg-[#2A2C36]"
                  >
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                  {!activePlan.isActive && (
                    <button
                      onClick={() =>
                        saveWorkoutPlan({ ...activePlan, isActive: true })
                      }
                      className="px-3 py-2 rounded-xl bg-[#9271FF]/20 border border-[#9271FF]/40 text-xs font-semibold text-[#d8cbff]"
                    >
                      Set Active
                    </button>
                  )}
                  {workoutPlans.length > 1 && (
                    <button
                      onClick={() => deleteWorkoutPlan(activePlan.id)}
                      className="p-2 rounded-xl bg-red-500/15 text-red-400 hover:bg-red-500/25"
                      title="Delete plan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {!activePlan ? (
            <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-8 text-center space-y-4">
              <Calendar className="w-10 h-10 text-[#B8F36B] mx-auto" />
              <h2 className="text-lg font-bold text-white">No Workout Plans Yet</h2>
              <p className="text-xs text-[#92949F]">
                Create your first weekly workout routine with a single click.
              </p>
              <button
                onClick={handleCreatePlan}
                className="px-5 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
              >
                Create Starter 5-Day Split
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Weekly 7-Day Calendar Selector */}
              <div className="lg:col-span-4 space-y-2">
                {activePlan.days.map((day) => {
                  const selected = day.dayOfWeek === selectedDayOfWeek;
                  return (
                    <button
                      key={day.dayOfWeek}
                      onClick={() => setSelectedDayOfWeek(day.dayOfWeek)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition ${
                        selected
                          ? "bg-[#202127] border-[#B8F36B]"
                          : "bg-[#17181D] border-[#24262F] hover:border-[#343744]"
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold uppercase tracking-wider text-[#B8F36B]">
                          {day.dayOfWeek}
                        </div>
                        <div className="text-sm font-semibold text-white mt-0.5">
                          {day.title}
                        </div>
                        <div className="text-[11px] text-[#92949F]">
                          {day.isRestDay
                            ? "Rest Day"
                            : `${day.exercises.length} exercises`}
                        </div>
                      </div>
                      {day.completedAt && (
                        <CheckCircle2 className="w-4 h-4 text-[#B8F36B] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Selected Day Editor */}
              {currentDay && (
                <div className="lg:col-span-8 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <label className="text-[11px] text-[#92949F] uppercase font-semibold">
                        {currentDay.dayOfWeek} Focus
                      </label>
                      <input
                        type="text"
                        value={currentDay.title}
                        onChange={(e) => updateCurrentDay({ title: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-sm font-bold text-white"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          updateCurrentDay({ isRestDay: !currentDay.isRestDay })
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                          currentDay.isRestDay
                            ? "bg-[#9271FF]/20 border-[#9271FF] text-[#d8cbff]"
                            : "bg-[#202127] border-[#2D303B] text-[#92949F]"
                        }`}
                      >
                        {currentDay.isRestDay ? "Rest Day ✓" : "Mark as Rest Day"}
                      </button>

                      <button
                        onClick={() =>
                          updateCurrentDay({
                            completedAt: currentDay.completedAt
                              ? null
                              : new Date().toISOString(),
                          })
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                          currentDay.completedAt
                            ? "bg-[#B8F36B] text-[#101114]"
                            : "bg-[#202127] border border-[#2D303B] text-white"
                        }`}
                      >
                        {currentDay.completedAt ? "Completed ✓" : "Mark Done"}
                      </button>
                    </div>
                  </div>

                  {/* Exercises List */}
                  {!currentDay.isRestDay && (
                    <div className="space-y-3">
                      {currentDay.exercises.map((ex, idx) => (
                        <div
                          key={ex.id}
                          className="p-3.5 rounded-2xl bg-[#202127] border border-[#2B2E38] space-y-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/workouts/exercises/${ex.exerciseSlug}`}
                              className="text-sm font-bold text-white hover:text-[#B8F36B]"
                            >
                              {ex.exerciseName}
                            </Link>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => moveExercise(idx, -1)}
                                className="p-1.5 rounded-lg hover:bg-[#2B2E38] text-[#92949F]"
                                aria-label="Move up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => moveExercise(idx, 1)}
                                className="p-1.5 rounded-lg hover:bg-[#2B2E38] text-[#92949F]"
                                aria-label="Move down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => removeExercise(ex.id)}
                                className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400"
                                aria-label="Remove exercise"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-2 text-xs">
                            <div>
                              <label className="text-[10px] text-[#92949F]">Sets</label>
                              <input
                                type="number"
                                min={1}
                                value={ex.sets}
                                onChange={(e) =>
                                  updateExerciseField(
                                    ex.id,
                                    "sets",
                                    parseInt(e.target.value, 10) || 1
                                  )
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-[#92949F]">Reps</label>
                              <input
                                type="text"
                                value={ex.reps}
                                onChange={(e) =>
                                  updateExerciseField(ex.id, "reps", e.target.value)
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-[#92949F]">
                                Weight ({profile.unitPreference})
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={ex.weightKg}
                                onChange={(e) =>
                                  updateExerciseField(
                                    ex.id,
                                    "weightKg",
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-white"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-[#92949F]">Rest (s)</label>
                              <input
                                type="number"
                                min={15}
                                step={15}
                                value={ex.restSeconds}
                                onChange={(e) =>
                                  updateExerciseField(
                                    ex.id,
                                    "restSeconds",
                                    parseInt(e.target.value, 10) || 60
                                  )
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-white"
                              />
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Add Exercise Row */}
                      <div className="flex flex-wrap gap-2 pt-2">
                        <select
                          value={addingExerciseSlug}
                          onChange={(e) => setAddingExerciseSlug(e.target.value)}
                          className="flex-1 min-w-[200px] px-3 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
                        >
                          {EXERCISES.map((ex) => (
                            <option key={ex.slug} value={ex.slug}>
                              {ex.name} ({ex.category})
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={handleAddExerciseToDay}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
                        >
                          <Plus className="w-4 h-4" /> Add Exercise
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Day Notes */}
                  <div>
                    <label className="text-[11px] text-[#92949F] font-semibold">
                      Workout Notes
                    </label>
                    <textarea
                      rows={2}
                      value={currentDay.notes || ""}
                      onChange={(e) => updateCurrentDay({ notes: e.target.value })}
                      placeholder="Add warm-up cues, tempo notes, or progression goals..."
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white placeholder-[#686B78]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function WorkoutsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-[#92949F]">Loading workouts...</div>}>
      <WorkoutsContent />
    </Suspense>
  );
}
