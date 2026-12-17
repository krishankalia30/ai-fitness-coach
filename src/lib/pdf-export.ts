import { jsPDF } from "jspdf";
import type {
  BodyMetric,
  DailyHabit,
  HabitLog,
  MealEntry,
  MealPlan,
  UserProfile,
  WorkoutPlan,
  WorkoutSession,
} from "@/types/fitness";

function applyHeaderAndFooter(doc: jsPDF, title: string, subtitle: string) {
  const pageCount = doc.getNumberOfPages();
  const generatedDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    // Dark branded header bar
    doc.setFillColor(16, 17, 20);
    doc.rect(0, 0, 210, 28, "F");

    // Lime green accent strip
    doc.setFillColor(184, 243, 107);
    doc.rect(0, 28, 210, 1.5, "F");

    doc.setTextColor(184, 243, 107);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("AI Fitness Coach", 14, 12);

    doc.setTextColor(146, 148, 159);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text("Your Personal AI Fitness Partner", 14, 18);

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(title, 196, 12, { align: "right" });

    doc.setTextColor(146, 113, 255);
    doc.setFontSize(8.5);
    doc.text(subtitle, 196, 18, { align: "right" });

    // Footer
    doc.setDrawColor(220, 222, 230);
    doc.line(14, 282, 196, 282);
    doc.setTextColor(110, 115, 130);
    doc.setFontSize(8);
    doc.text(`Generated: ${generatedDate}`, 14, 288);
    doc.text(`Page ${i} of ${pageCount}`, 196, 288, { align: "right" });
  }
}

export function buildWeeklyWorkoutPdf(
  profile: UserProfile,
  plan: WorkoutPlan
): { doc: jsPDF; filename: string } {
  const doc = new jsPDF();
  let y = 38;

  doc.setTextColor(20, 22, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Athlete: ${profile.fullName}`, 14, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Plan: ${plan.name}`, 14, y + 6);
  y += 16;

  plan.days.forEach((day) => {
    if (y > 255) {
      doc.addPage();
      y = 38;
    }

    doc.setFillColor(23, 24, 29);
    doc.roundedRect(14, y, 182, 8, 1.5, 1.5, "F");
    doc.setTextColor(184, 243, 107);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(`${day.dayOfWeek.toUpperCase()} — ${day.title}`, 18, y + 5.5);
    y += 12;

    if (day.isRestDay || day.exercises.length === 0) {
      doc.setTextColor(100, 105, 120);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9.5);
      doc.text("Rest & Active Recovery", 18, y);
      y += 8;
    } else {
      day.exercises.forEach((ex, idx) => {
        if (y > 268) {
          doc.addPage();
          y = 38;
        }
        doc.setTextColor(25, 27, 34);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(
          `${idx + 1}. ${ex.exerciseName} — ${ex.sets} sets × ${ex.reps} @ ${ex.weightKg} ${profile.unitPreference} (Rest ${ex.restSeconds}s)`,
          18,
          y
        );
        y += 6;
      });
    }

    if (day.notes) {
      doc.setTextColor(146, 113, 255);
      doc.setFontSize(8.5);
      doc.text(`Notes: ${day.notes}`, 18, y);
      y += 6;
    }
    y += 4;
  });

  applyHeaderAndFooter(doc, "Weekly Workout Schedule", plan.name);
  return { doc, filename: `ai-fitness-coach-weekly-workout.pdf` };
}

export function buildMonthlyFitnessPdf(params: {
  profile: UserProfile;
  sessions: WorkoutSession[];
  bodyMetrics: BodyMetric[];
  meals: MealEntry[];
  habits: DailyHabit[];
  habitLogs: HabitLog[];
}): { doc: jsPDF; filename: string } {
  const { profile, sessions, bodyMetrics, meals, habits, habitLogs } = params;
  const doc = new jsPDF();
  const monthName = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  let y = 38;

  doc.setTextColor(20, 22, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Athlete: ${profile.fullName}`, 14, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`Goal: ${profile.fitnessGoal.replace("_", " ")}`, 14, y + 6);
  y += 16;

  // Workout Summary
  const totalVolume = sessions.reduce((a, s) => a + s.totalVolumeKg, 0);
  const totalSets = sessions.reduce((a, s) => a + s.totalSets, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("1. Workout & Progression Summary", 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Completed Sessions: ${sessions.length}`, 18, y);
  doc.text(`Total Sets Logged: ${totalSets}`, 18, y + 5.5);
  doc.text(`Total Training Volume: ${totalVolume.toLocaleString()} ${profile.unitPreference}`, 18, y + 11);
  y += 20;

  // Weight History
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("2. Weight Progression", 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  if (bodyMetrics.length === 0) {
    doc.text("No body weight entries recorded yet.", 18, y);
    y += 8;
  } else {
    bodyMetrics.slice(-6).forEach((bm) => {
      doc.text(`${bm.recordedDate}: ${bm.weightKg} ${profile.unitPreference}`, 18, y);
      y += 5.5;
    });
    y += 4;
  }

  // Nutrition Overview
  const avgCalories =
    meals.length > 0
      ? Math.round(meals.reduce((a, m) => a + m.totalCalories, 0) / Math.max(1, new Set(meals.map((m) => m.mealDate)).size))
      : 0;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("3. Nutrition Overview", 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Logged Meals: ${meals.length} | Avg Daily Calories: ${avgCalories} kcal`, 18, y);
  y += 12;

  // Habit Completion
  const completedCount = habitLogs.filter((l) => l.completed).length;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("4. Habit Completion Summary", 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`Tracked Habits: ${habits.length} | Total Check-ins Completed: ${completedCount}`, 18, y);

  applyHeaderAndFooter(doc, "Monthly Fitness Report", monthName);
  return { doc, filename: `ai-fitness-coach-monthly-report.pdf` };
}

export function buildMealPlanPdf(
  profile: UserProfile,
  mealPlan: MealPlan
): { doc: jsPDF; filename: string } {
  const doc = new jsPDF();
  let y = 38;

  doc.setTextColor(20, 22, 28);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`Prepared for: ${profile.fullName}`, 14, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    `Target: ${mealPlan.preferences.dailyCalorieTarget} kcal | Protein: ${mealPlan.preferences.proteinTargetG}g`,
    14,
    y + 6
  );
  y += 15;

  mealPlan.days.forEach((d) => {
    if (y > 250) {
      doc.addPage();
      y = 38;
    }
    doc.setFillColor(23, 24, 29);
    doc.roundedRect(14, y, 182, 7.5, 1.5, 1.5, "F");
    doc.setTextColor(184, 243, 107);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(d.day.toUpperCase(), 18, y + 5.2);
    y += 11;

    d.meals.forEach((m) => {
      if (y > 265) {
        doc.addPage();
        y = 38;
      }
      doc.setTextColor(25, 27, 34);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.text(
        `[${m.mealType.toUpperCase()}] ${m.name} (${m.calories} kcal, P:${m.proteinG}g C:${m.carbsG}g F:${m.fatG}g)`,
        18,
        y
      );
      y += 4.8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(95, 100, 115);
      doc.text(`Ingredients: ${m.ingredients.join(", ")}`, 20, y, { maxWidth: 172 });
      y += 7;
    });
    y += 3;
  });

  if (mealPlan.groceryList.length > 0) {
    doc.addPage();
    y = 38;
    doc.setTextColor(20, 22, 28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Weekly Grocery List", 14, y);
    y += 8;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    mealPlan.groceryList.forEach((g) => {
      if (y > 272) {
        doc.addPage();
        y = 38;
      }
      doc.text(`[ ] ${g.item}`, 18, y);
      y += 5.5;
    });
  }

  applyHeaderAndFooter(doc, "Weekly Meal Plan", mealPlan.title);
  return { doc, filename: `ai-fitness-coach-meal-plan.pdf` };
}

export async function sharePdfDocument(doc: jsPDF, filename: string, shareTitle: string) {
  const blob = doc.output("blob");
  const file = new File([blob], filename, { type: "application/pdf" });

  if (
    typeof navigator !== "undefined" &&
    "canShare" in navigator &&
    navigator.canShare({ files: [file] })
  ) {
    await navigator.share({
      title: shareTitle,
      text: "Check out my report from AI Fitness Coach!",
      files: [file],
    });
    return "shared";
  }

  // Fallback: trigger download
  doc.save(filename);
  return "downloaded";
}
