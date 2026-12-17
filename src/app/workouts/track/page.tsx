"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Trophy,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Dumbbell,
} from "lucide-react";
import { useFitness } from "@/lib/store";
import { EXERCISES } from "@/data/exercises";
import { DAYS_OF_WEEK, type DayOfWeek, type WorkoutDay, type WorkoutSetLog } from "@/types/fitness";

function buildSetsFromDay(dayPlan: WorkoutDay | undefined): WorkoutSetLog[] {
  if (!dayPlan || dayPlan.exercises.length === 0) return [];
  const initialSets: WorkoutSetLog[] = [];
  dayPlan.exercises.forEach((ex) => {
    for (let s = 1; s <= ex.sets; s++) {
      const defaultReps = parseInt(ex.reps, 10) || 10;
      initialSets.push({
        id: `${ex.id}-s${s}`,
        exerciseSlug: ex.exerciseSlug,
        exerciseName: ex.exerciseName,
        setNumber: s,
        repsCompleted: defaultReps,
        weightKg: ex.weightKg,
        isPr: false,
        completed: false,
      });
    }
  });
  return initialSets;
}

function computeDurationMinutes(startedAtIso: string): number {
  return Math.max(1, Math.round((Date.now() - new Date(startedAtIso).getTime()) / 60000));
}

function getTodayDayName(): DayOfWeek {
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

export default function WorkoutTrackerPage() {
  const router = useRouter();
  const { workoutPlans, sessions, addWorkoutSession, profile } = useFitness();
  const activePlan = workoutPlans.find((p) => p.isActive) || workoutPlans[0];
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayDayName());
  const [startedAt] = useState<string>(() => new Date().toISOString());

  const dayPlan = useMemo(
    () => activePlan?.days.find((d) => d.dayOfWeek === selectedDay),
    [activePlan, selectedDay]
  );

  const [sessionTitle, setSessionTitle] = useState(dayPlan?.title || "Custom Workout");
  const [setLogs, setSetLogs] = useState<WorkoutSetLog[]>(() => buildSetsFromDay(dayPlan));
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Rest timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const handleDaySelect = (nextDay: DayOfWeek) => {
    setSelectedDay(nextDay);
    const nextPlan = activePlan?.days.find((d) => d.dayOfWeek === nextDay);
    setSessionTitle(nextPlan?.title || "Custom Workout");
    setSetLogs(buildSetsFromDay(nextPlan));
  };

  // Countdown tick
  useEffect(() => {
    if (!timerRunning || restRemaining <= 0) return;
    const id = setTimeout(() => {
      if (restRemaining <= 1) {
        setRestRemaining(0);
        setTimerRunning(false);
      } else {
        setRestRemaining((r) => r - 1);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [timerRunning, restRemaining]);

  // Historical max weight per exercise for PR detection
  const historicalMaxByExercise = useMemo(() => {
    const map = new Map<string, number>();
    sessions.forEach((sess) => {
      sess.sets.forEach((st) => {
        const prev = map.get(st.exerciseSlug) || 0;
        if (st.weightKg > prev) map.set(st.exerciseSlug, st.weightKg);
      });
    });
    return map;
  }, [sessions]);

  const startRestTimer = (seconds: number) => {
    setRestRemaining(seconds);
    setTimerRunning(true);
  };

  const toggleSetCompleted = (setId: string, defaultRest = 90) => {
    setSetLogs((prev) =>
      prev.map((st) => {
        if (st.id !== setId) return st;
        const nextCompleted = !st.completed;
        const prevMax = historicalMaxByExercise.get(st.exerciseSlug) || 0;
        const isPr = nextCompleted && st.weightKg > 0 && st.weightKg > prevMax;
        if (nextCompleted) startRestTimer(defaultRest);
        return { ...st, completed: nextCompleted, isPr };
      })
    );
  };

  const updateSetField = (setId: string, field: "repsCompleted" | "weightKg", value: number) => {
    setSetLogs((prev) =>
      prev.map((st) => (st.id === setId ? { ...st, [field]: Math.max(0, value) } : st))
    );
  };

  const addQuickExercise = (slug: string) => {
    const ex = EXERCISES.find((e) => e.slug === slug);
    if (!ex) return;
    const newSets: WorkoutSetLog[] = Array.from({ length: ex.recommendedSets }, (_, i) => ({
      id: `quick-${Date.now()}-${i}`,
      exerciseSlug: ex.slug,
      exerciseName: ex.name,
      setNumber: i + 1,
      repsCompleted: parseInt(ex.recommendedReps, 10) || 10,
      weightKg: 0,
      isPr: false,
      completed: false,
    }));
    setSetLogs((prev) => [...prev, ...newSets]);
  };

  const completedSets = setLogs.filter((s) => s.completed);
  const totalVolumeKg = completedSets.reduce(
    (acc, s) => acc + s.weightKg * s.repsCompleted,
    0
  );

  const handleFinishWorkout = async () => {
    setSaving(true);
    const completedAt = new Date().toISOString();
    const durationMinutes = computeDurationMinutes(startedAt);
    await addWorkoutSession({
      planId: activePlan?.id,
      workoutDayId: dayPlan?.id,
      title: sessionTitle,
      startedAt,
      completedAt,
      durationMinutes,
      totalSets: completedSets.length,
      totalVolumeKg: Math.round(totalVolumeKg),
      notes: notes || undefined,
      sets: completedSets,
    });
    setSaving(false);
    router.push("/progress");
  };

  // Group sets by exerciseName
  const groupedExercises = useMemo(() => {
    const map = new Map<string, WorkoutSetLog[]>();
    setLogs.forEach((st) => {
      const list = map.get(st.exerciseName) || [];
      list.push(st);
      map.set(st.exerciseName, list);
    });
    return Array.from(map.entries());
  }, [setLogs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/workouts"
          className="inline-flex items-center gap-2 text-sm text-[#92949F] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Workouts
        </Link>

        <select
          value={selectedDay}
          onChange={(e) => handleDaySelect(e.target.value as DayOfWeek)}
          className="px-3.5 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-semibold text-white"
        >
          {DAYS_OF_WEEK.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Header + Rest Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <input
              type="text"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              className="text-xl font-bold text-white bg-transparent border-b border-transparent focus:border-[#B8F36B] focus:outline-none w-full"
            />
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#B8F36B]/15 text-[#B8F36B] shrink-0">
              {completedSets.length} / {setLogs.length} Sets
            </span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-[#92949F]">
            <span>
              Total Volume:{" "}
              <strong className="text-white">
                {Math.round(totalVolumeKg).toLocaleString()} {profile.unitPreference}
              </strong>
            </span>
            <span>
              PRs Hit:{" "}
              <strong className="text-[#9271FF]">
                {completedSets.filter((s) => s.isPr).length}
              </strong>
            </span>
          </div>
        </div>

        {/* Rest Timer Widget */}
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs text-[#92949F] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#9271FF]" /> Rest Timer
            </div>
            <div className="text-3xl font-mono font-bold text-white mt-1">
              {String(Math.floor(restRemaining / 60)).padStart(2, "0")}:
              {String(restRemaining % 60).padStart(2, "0")}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTimerRunning((r) => !r)}
              className="p-2.5 rounded-xl bg-[#B8F36B] text-[#101114] font-bold"
              aria-label={timerRunning ? "Pause timer" : "Start timer"}
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={() => startRestTimer(90)}
              className="p-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
              title="Reset 90s"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Exercise Set Lists */}
      {groupedExercises.length === 0 ? (
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-8 text-center space-y-4">
          <Dumbbell className="w-10 h-10 text-[#92949F] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white">No exercises queued for {selectedDay}</h2>
            <p className="text-xs text-[#92949F]">
              Add an exercise below to start an ad-hoc workout, or configure your weekly split in the Workout Planner.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedExercises.map(([exerciseName, sets]) => (
            <div
              key={exerciseName}
              className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">{exerciseName}</h3>
                {sets.some((s) => s.isPr) && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#9271FF]/20 text-[#9271FF]">
                    <Trophy className="w-3 h-3" /> New PR
                  </span>
                )}
              </div>

              <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-[#92949F] px-2">
                <span className="col-span-2">SET</span>
                <span className="col-span-4">WEIGHT ({profile.unitPreference})</span>
                <span className="col-span-4">REPS</span>
                <span className="col-span-2 text-right">DONE</span>
              </div>

              <div className="space-y-2">
                {sets.map((st) => (
                  <div
                    key={st.id}
                    className={`grid grid-cols-12 gap-2 items-center p-2 rounded-xl border transition ${
                      st.completed
                        ? "bg-[#B8F36B]/10 border-[#B8F36B]/30"
                        : "bg-[#202127] border-[#2A2C35]"
                    }`}
                  >
                    <span className="col-span-2 text-xs font-bold text-white pl-1">
                      #{st.setNumber}
                    </span>
                    <div className="col-span-4">
                      <input
                        type="number"
                        min={0}
                        step={0.5}
                        value={st.weightKg}
                        onChange={(e) =>
                          updateSetField(st.id, "weightKg", parseFloat(e.target.value) || 0)
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-xs text-white"
                      />
                    </div>
                    <div className="col-span-4">
                      <input
                        type="number"
                        min={0}
                        value={st.repsCompleted}
                        onChange={(e) =>
                          updateSetField(st.id, "repsCompleted", parseInt(e.target.value, 10) || 0)
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#14151A] border border-[#2D303B] text-xs text-white"
                      />
                    </div>
                    <div className="col-span-2 flex justify-end">
                      <button
                        onClick={() => toggleSetCompleted(st.id)}
                        className={`p-1.5 rounded-lg transition ${
                          st.completed
                            ? "bg-[#B8F36B] text-[#101114]"
                            : "bg-[#14151A] text-[#92949F] hover:text-white"
                        }`}
                        aria-label="Mark set complete"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Add Exercise + Finish */}
      <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                addQuickExercise(e.target.value);
                e.target.value = "";
              }
            }}
            className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
          >
            <option value="" disabled>
              + Add an exercise to this session...
            </option>
            {EXERCISES.map((ex) => (
              <option key={ex.slug} value={ex.slug}>
                {ex.name} ({ex.category})
              </option>
            ))}
          </select>
        </div>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Session notes (energy level, RPE, form cues)..."
          rows={2}
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white placeholder-[#6E7180] focus:outline-none focus:border-[#B8F36B]"
        />

        <button
          onClick={handleFinishWorkout}
          disabled={saving || completedSets.length === 0}
          className="w-full py-3.5 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {saving ? "Saving Workout..." : "Finish & Save Workout"}
        </button>
      </div>
    </div>
  );
}
