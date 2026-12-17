"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Dumbbell,
  Clock,
  Repeat,
  AlertTriangle,
  ShieldCheck,
  Plus,
  Check,
  Camera,
} from "lucide-react";
import { getExerciseBySlug } from "@/data/exercises";
import { MuscleDiagram } from "@/components/MuscleDiagram";
import { useFitness } from "@/lib/store";
import { createStarterWorkoutPlan } from "@/data/defaults";
import { DAYS_OF_WEEK, type DayOfWeek } from "@/types/fitness";

export default function ExerciseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const exercise = getExerciseBySlug(slug);
  const { workoutPlans, saveWorkoutPlan } = useFitness();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>("Monday");
  const [added, setAdded] = useState(false);

  if (!exercise) {
    return (
      <div className="py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Exercise Not Found</h1>
        <Link
          href="/workouts"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#B8F36B] text-[#101114] text-sm font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Exercise Library
        </Link>
      </div>
    );
  }

  const handleAddToPlan = async () => {
    const active = workoutPlans.find((p) => p.isActive) || workoutPlans[0] || createStarterWorkoutPlan();
    const updatedDays = active.days.map((d) => {
      if (d.dayOfWeek !== selectedDay) return d;
      return {
        ...d,
        isRestDay: false,
        exercises: [
          ...d.exercises,
          {
            id: `we-${Date.now()}`,
            exerciseSlug: exercise.slug,
            exerciseName: exercise.name,
            sets: exercise.recommendedSets,
            reps: exercise.recommendedReps,
            weightKg: 0,
            restSeconds: exercise.restSeconds,
          },
        ],
      };
    });
    await saveWorkoutPlan({
      ...active,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/workouts"
          className="inline-flex items-center gap-2 text-sm text-[#92949F] hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" /> Exercise Library
        </Link>

        {(exercise.slug === "squats" || exercise.slug === "push-ups") && (
          <Link
            href={`/workouts/form-coach?exercise=${exercise.slug === "squats" ? "squats" : "pushups"}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#9271FF]/20 border border-[#9271FF]/40 text-xs font-bold text-[#d5c7ff] hover:bg-[#9271FF]/30 transition"
          >
            <Camera className="w-4 h-4 text-[#9271FF]" />
            Analyze Form with AI Camera
          </Link>
        )}
      </div>

      {/* Hero Card */}
      <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[#B8F36B]/15 text-[#B8F36B] text-xs font-bold">
              {exercise.category}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#202127] text-white text-xs font-semibold border border-[#2D303B]">
              {exercise.difficulty}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-[#202127] text-[#92949F] text-xs">
              {exercise.equipment}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-white">{exercise.name}</h1>

          <div className="space-y-1 text-sm">
            <p className="text-white">
              <span className="text-[#92949F]">Primary Target:</span> {exercise.targetMuscle}
            </p>
            {exercise.secondaryMuscles.length > 0 && (
              <p className="text-[#92949F]">
                Secondary: {exercise.secondaryMuscles.join(", ")}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-[#202127] border border-[#2A2C35]">
              <div className="flex items-center gap-1.5 text-xs text-[#92949F]">
                <Dumbbell className="w-3.5 h-3.5 text-[#B8F36B]" /> Sets
              </div>
              <div className="text-lg font-bold text-white mt-1">{exercise.recommendedSets}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#202127] border border-[#2A2C35]">
              <div className="flex items-center gap-1.5 text-xs text-[#92949F]">
                <Repeat className="w-3.5 h-3.5 text-[#9271FF]" /> Reps
              </div>
              <div className="text-lg font-bold text-white mt-1">{exercise.recommendedReps}</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#202127] border border-[#2A2C35]">
              <div className="flex items-center gap-1.5 text-xs text-[#92949F]">
                <Clock className="w-3.5 h-3.5 text-sky-400" /> Rest
              </div>
              <div className="text-lg font-bold text-white mt-1">{exercise.restSeconds}s</div>
            </div>
          </div>

          {/* Add to Plan */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <select
              value={selectedDay}
              onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
              className="px-3 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs text-white"
            >
              {DAYS_OF_WEEK.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <button
              onClick={handleAddToPlan}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold hover:brightness-105 transition"
            >
              {added ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {added ? `Added to ${selectedDay}` : "Add to Workout Plan"}
            </button>
          </div>
        </div>

        <MuscleDiagram category={exercise.category} />
      </div>

      {/* Instructions & Coaching Cues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">Step-by-Step Instructions</h2>
          <ol className="space-y-3">
            {exercise.instructions.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm text-[#d4d6df]">
                <span className="w-6 h-6 rounded-full bg-[#B8F36B]/15 text-[#B8F36B] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-4">
          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" /> Common Mistakes
            </h2>
            <ul className="space-y-2 text-sm text-[#92949F]">
              {exercise.commonMistakes.map((m, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-amber-400">•</span>
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#B8F36B]" /> Safety Tips
            </h2>
            <ul className="space-y-2 text-sm text-[#92949F]">
              {exercise.safetyTips.map((tip, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-[#B8F36B]">•</span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
