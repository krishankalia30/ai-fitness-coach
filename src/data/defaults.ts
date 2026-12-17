import type {
  BodyMetric,
  DailyHabit,
  HabitLog,
  MealEntry,
  UserProfile,
  WaterLog,
  WorkoutPlan,
  WorkoutSession,
} from "@/types/fitness";

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getOffsetDateISO(daysAgo: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - daysAgo);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const DEFAULT_HABITS: DailyHabit[] = [
  { id: "hab-water", title: "Drink enough water", targetLabel: "3,000 ml", isDefault: true },
  { id: "hab-workout", title: "Complete workout", targetLabel: "Today's session", isDefault: true },
  { id: "hab-protein", title: "Eat enough protein", targetLabel: "Hit macro goal", isDefault: true },
  { id: "hab-sleep", title: "Sleep adequately", targetLabel: "7–9 hours", isDefault: true },
  { id: "hab-steps", title: "Complete daily steps", targetLabel: "10,000 steps", isDefault: true },
  { id: "hab-stretch", title: "Stretch", targetLabel: "10 min mobility", isDefault: true },
  { id: "hab-nutrition", title: "Maintain nutrition goals", targetLabel: "Within calories", isDefault: true },
];

export const DEFAULT_PROFILE: UserProfile = {
  id: "guest",
  fullName: "Guest Athlete",
  email: "",
  fitnessExperience: "intermediate",
  fitnessGoal: "general_fitness",
  activityLevel: "moderate",
  dietaryPreferences: [],
  dailyCalorieTarget: 2200,
  dailyProteinTarget: 150,
  dailyCarbsTarget: 240,
  dailyFatTarget: 70,
  dailyWaterTargetMl: 3000,
  dailyStepsTarget: 10000,
  unitPreference: "kg",
  notificationsEnabled: true,
};

export function createStarterWorkoutPlan(): WorkoutPlan {
  const now = new Date().toISOString();
  return {
    id: `plan-${Date.now()}`,
    name: "5-Day Balanced Split",
    description: "Classic strength & hypertrophy weekly split",
    isActive: true,
    createdAt: now,
    updatedAt: now,
    days: [
      {
        id: "day-mon",
        dayOfWeek: "Monday",
        title: "Chest + Triceps",
        isRestDay: false,
        exercises: [
          { id: "we-1", exerciseSlug: "bench-press", exerciseName: "Bench Press", sets: 4, reps: "8-10", weightKg: 60, restSeconds: 120 },
          { id: "we-2", exerciseSlug: "incline-bench-press", exerciseName: "Incline Bench Press", sets: 3, reps: "8-10", weightKg: 50, restSeconds: 90 },
          { id: "we-3", exerciseSlug: "triceps-pushdown", exerciseName: "Triceps Pushdown", sets: 3, reps: "12-15", weightKg: 25, restSeconds: 60 },
        ],
      },
      {
        id: "day-tue",
        dayOfWeek: "Tuesday",
        title: "Back + Biceps",
        isRestDay: false,
        exercises: [
          { id: "we-4", exerciseSlug: "lat-pulldown", exerciseName: "Lat Pulldown", sets: 4, reps: "10-12", weightKg: 55, restSeconds: 90 },
          { id: "we-5", exerciseSlug: "barbell-rows", exerciseName: "Barbell Rows", sets: 3, reps: "8-10", weightKg: 60, restSeconds: 90 },
          { id: "we-6", exerciseSlug: "dumbbell-curls", exerciseName: "Dumbbell Curls", sets: 3, reps: "10-12", weightKg: 14, restSeconds: 60 },
        ],
      },
      {
        id: "day-wed",
        dayOfWeek: "Wednesday",
        title: "Legs",
        isRestDay: false,
        exercises: [
          { id: "we-7", exerciseSlug: "squats", exerciseName: "Squats", sets: 4, reps: "6-10", weightKg: 80, restSeconds: 120 },
          { id: "we-8", exerciseSlug: "leg-press", exerciseName: "Leg Press", sets: 3, reps: "10-12", weightKg: 120, restSeconds: 90 },
          { id: "we-9", exerciseSlug: "calf-raises", exerciseName: "Calf Raises", sets: 4, reps: "15-20", weightKg: 40, restSeconds: 45 },
        ],
      },
      {
        id: "day-thu",
        dayOfWeek: "Thursday",
        title: "Rest & Recovery",
        isRestDay: true,
        exercises: [],
      },
      {
        id: "day-fri",
        dayOfWeek: "Friday",
        title: "Shoulders + Abs",
        isRestDay: false,
        exercises: [
          { id: "we-10", exerciseSlug: "shoulder-press", exerciseName: "Shoulder Press", sets: 4, reps: "8-10", weightKg: 40, restSeconds: 90 },
          { id: "we-11", exerciseSlug: "lateral-raises", exerciseName: "Lateral Raises", sets: 4, reps: "12-15", weightKg: 10, restSeconds: 60 },
          { id: "we-12", exerciseSlug: "planks", exerciseName: "Planks", sets: 3, reps: "60 sec", weightKg: 0, restSeconds: 60 },
        ],
      },
      {
        id: "day-sat",
        dayOfWeek: "Saturday",
        title: "Full Body Conditioning",
        isRestDay: false,
        exercises: [
          { id: "we-13", exerciseSlug: "kettlebell-swings", exerciseName: "Kettlebell Swings", sets: 4, reps: "15-20", weightKg: 20, restSeconds: 75 },
          { id: "we-14", exerciseSlug: "push-ups", exerciseName: "Push-ups", sets: 3, reps: "15", weightKg: 0, restSeconds: 60 },
        ],
      },
      {
        id: "day-sun",
        dayOfWeek: "Sunday",
        title: "Rest",
        isRestDay: true,
        exercises: [],
      },
    ],
  };
}

export function buildSampleDemoData(): {
  meals: MealEntry[];
  waterLogs: WaterLog[];
  bodyMetrics: BodyMetric[];
  sessions: WorkoutSession[];
  habitLogs: HabitLog[];
  workoutPlans: WorkoutPlan[];
} {
  const today = getTodayISO();
  const meals: MealEntry[] = [
    {
      id: "demo-meal-1",
      mealType: "breakfast",
      mealDate: today,
      title: "Sample: Protein Oats & Berries",
      totalCalories: 420,
      totalProteinG: 32,
      totalCarbsG: 54,
      totalFatG: 9,
      totalFibreG: 8,
      totalSugarG: 11,
      aiProvider: "Sample Demo",
      createdAt: new Date().toISOString(),
      items: [
        {
          id: "demo-fi-1",
          name: "Rolled Oats with Whey & Blueberries",
          portionSize: "1 bowl (320g)",
          calories: 420,
          proteinG: 32,
          carbsG: 54,
          fatG: 9,
          fibreG: 8,
          sugarG: 11,
        },
      ],
    },
    {
      id: "demo-meal-2",
      mealType: "lunch",
      mealDate: today,
      title: "Sample: Chicken Rice Bowl",
      totalCalories: 550,
      totalProteinG: 42,
      totalCarbsG: 58,
      totalFatG: 16,
      totalFibreG: 7,
      totalSugarG: 4,
      aiProvider: "Sample Demo",
      createdAt: new Date().toISOString(),
      items: [
        {
          id: "demo-fi-2",
          name: "Grilled Chicken Breast, Jasmine Rice & Broccoli",
          portionSize: "1 bowl (420g)",
          calories: 550,
          proteinG: 42,
          carbsG: 58,
          fatG: 16,
          fibreG: 7,
          sugarG: 4,
        },
      ],
    },
  ];

  const waterLogs: WaterLog[] = [
    { id: "demo-w1", logDate: today, amountMl: 1500 },
  ];

  const bodyMetrics: BodyMetric[] = [
    { id: "demo-bm-5", recordedDate: getOffsetDateISO(21), weightKg: 76.8, steps: 7800 },
    { id: "demo-bm-4", recordedDate: getOffsetDateISO(14), weightKg: 76.2, steps: 8900 },
    { id: "demo-bm-3", recordedDate: getOffsetDateISO(7), weightKg: 75.7, steps: 9400 },
    { id: "demo-bm-2", recordedDate: getOffsetDateISO(2), weightKg: 75.3, steps: 10200 },
    { id: "demo-bm-1", recordedDate: today, weightKg: 75.1, steps: 8450 },
  ];

  const sessions: WorkoutSession[] = [
    {
      id: "demo-ws-1",
      title: "Chest + Triceps",
      startedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
      completedAt: new Date(Date.now() - 4 * 86400000 + 3000000).toISOString(),
      durationMinutes: 50,
      totalSets: 10,
      totalVolumeKg: 2850,
      sets: [
        { id: "ds-1", exerciseSlug: "bench-press", exerciseName: "Bench Press", setNumber: 1, repsCompleted: 10, weightKg: 60, isPr: true, completed: true },
        { id: "ds-2", exerciseSlug: "bench-press", exerciseName: "Bench Press", setNumber: 2, repsCompleted: 9, weightKg: 60, isPr: false, completed: true },
      ],
    },
    {
      id: "demo-ws-2",
      title: "Back + Biceps",
      startedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      completedAt: new Date(Date.now() - 2 * 86400000 + 2700000).toISOString(),
      durationMinutes: 45,
      totalSets: 9,
      totalVolumeKg: 2420,
      sets: [
        { id: "ds-3", exerciseSlug: "lat-pulldown", exerciseName: "Lat Pulldown", setNumber: 1, repsCompleted: 12, weightKg: 55, isPr: true, completed: true },
      ],
    },
  ];

  const habitLogs: HabitLog[] = [
    { id: "demo-hl-1", habitId: "hab-water", logDate: today, completed: true },
    { id: "demo-hl-2", habitId: "hab-sleep", logDate: today, completed: true },
    { id: "demo-hl-3", habitId: "hab-stretch", logDate: today, completed: true },
  ];

  return {
    meals,
    waterLogs,
    bodyMetrics,
    sessions,
    habitLogs,
    workoutPlans: [createStarterWorkoutPlan()],
  };
}
