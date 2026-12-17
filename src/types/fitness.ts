export type DayOfWeek =
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday"
  | "Saturday"
  | "Sunday";

export const DAYS_OF_WEEK: DayOfWeek[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export type MuscleCategory =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Biceps"
  | "Triceps"
  | "Legs"
  | "Glutes"
  | "Abs"
  | "Forearms"
  | "Full Body";

export type DifficultyLevel = "Beginner" | "Intermediate" | "Advanced";

export interface Exercise {
  id: string;
  slug: string;
  name: string;
  category: MuscleCategory;
  targetMuscle: string;
  secondaryMuscles: string[];
  instructions: string[];
  equipment: string;
  difficulty: DifficultyLevel;
  recommendedSets: number;
  recommendedReps: string;
  restSeconds: number;
  commonMistakes: string[];
  safetyTips: string[];
}

export interface WorkoutExerciseItem {
  id: string;
  exerciseSlug: string;
  exerciseName: string;
  sets: number;
  reps: string;
  weightKg: number;
  restSeconds: number;
  notes?: string;
}

export interface WorkoutDay {
  id: string;
  dayOfWeek: DayOfWeek;
  title: string;
  isRestDay: boolean;
  notes?: string;
  completedAt?: string | null;
  exercises: WorkoutExerciseItem[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  days: WorkoutDay[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSetLog {
  id: string;
  exerciseSlug: string;
  exerciseName: string;
  setNumber: number;
  repsCompleted: number;
  weightKg: number;
  isPr: boolean;
  completed: boolean;
}

export interface WorkoutSession {
  id: string;
  planId?: string;
  workoutDayId?: string;
  title: string;
  startedAt: string;
  completedAt: string;
  durationMinutes: number;
  totalSets: number;
  totalVolumeKg: number;
  notes?: string;
  sets: WorkoutSetLog[];
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";

export interface FoodItem {
  id: string;
  name: string;
  portionSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  sugarG: number;
}

export interface MealEntry {
  id: string;
  mealType: MealType;
  mealDate: string; // YYYY-MM-DD
  title: string;
  imageUrl?: string;
  totalCalories: number;
  totalProteinG: number;
  totalCarbsG: number;
  totalFatG: number;
  totalFibreG: number;
  totalSugarG: number;
  aiProvider?: string;
  notes?: string;
  items: FoodItem[];
  createdAt: string;
}

export interface MealPlanPreferences {
  dietaryPreference: string;
  isVegetarian: boolean;
  dailyCalorieTarget: number;
  proteinTargetG: number;
  allergies: string[];
  restrictions: string;
  mealsPerDay: number;
  budgetLevel: "budget" | "moderate" | "flexible";
}

export interface PlannedMeal {
  id: string;
  mealType: MealType;
  name: string;
  ingredients: string[];
  portionSize: string;
  instructions: string[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  isFavorite?: boolean;
}

export interface MealPlanDay {
  day: DayOfWeek;
  meals: PlannedMeal[];
}

export interface MealPlan {
  id: string;
  title: string;
  preferences: MealPlanPreferences;
  days: MealPlanDay[];
  groceryList: { item: string; category: string; checked: boolean }[];
  createdAt: string;
}

export interface DailyHabit {
  id: string;
  title: string;
  targetLabel: string;
  isDefault: boolean;
}

export interface HabitLog {
  id: string;
  habitId: string;
  logDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface BodyMetric {
  id: string;
  recordedDate: string; // YYYY-MM-DD
  weightKg: number;
  steps?: number;
  notes?: string;
}

export interface WaterLog {
  id: string;
  logDate: string; // YYYY-MM-DD
  amountMl: number;
}

export type FitnessGoal =
  | "weight_loss"
  | "muscle_building"
  | "strength_improvement"
  | "general_fitness"
  | "endurance";

export type FitnessExperience = "beginner" | "intermediate" | "advanced";

export type ActivityLevel =
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  fitnessExperience: FitnessExperience;
  fitnessGoal: FitnessGoal;
  activityLevel: ActivityLevel;
  dietaryPreferences: string[];
  dailyCalorieTarget: number;
  dailyProteinTarget: number;
  dailyCarbsTarget: number;
  dailyFatTarget: number;
  dailyWaterTargetMl: number;
  dailyStepsTarget: number;
  unitPreference: "kg" | "lb";
  notificationsEnabled: boolean;
}
