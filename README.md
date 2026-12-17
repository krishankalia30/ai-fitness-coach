# AI Fitness Coach

**Your Personal AI Fitness Partner** — A full-stack, installable Progressive Web App (PWA) for nutrition tracking, AI meal photo analysis, personalized meal prep, exercise library exploration, workout planning & live tracking, habit tracking, camera-based pose form analysis, and PDF reporting.

---

## Features

- **Home Dashboard**: Daily calorie & macro rings, water & steps quick-loggers, today's scheduled workout, daily habit checklist, quick action cards, and weekly activity chart.
- **AI Meal Photo Analysis**: Capture live meal photos via device camera or upload images, analyze with **OpenAI Vision (`gpt-4o-mini`)** or **Google Gemini Vision (`gemini-2.5-flash`)**, adjust portions and macros, and save to Breakfast, Lunch, Dinner, or Snacks. Includes a sample demo mode when API keys are not yet configured.
- **AI Meal Preparation**: Generate allergy-safe 7-day meal plans with dietary preferences, macro targets, meal replacement, favorites, and an interactive grocery checklist.
- **Complete Gym Exercise Library**: 40+ exercises across 10 muscle groups (Chest, Back, Shoulders, Biceps, Triceps, Legs, Glutes, Abs, Forearms, Full Body) with search, filters, anatomical muscle diagrams, instructions, common mistakes, and safety tips.
- **Personal Workout Builder & Live Tracker**: Create/duplicate multiple weekly workout splits, reorder exercises, log sets/reps/weights with automatic PR detection, and use the built-in Rest Timer.
- **AI Camera Form Coach**: Real-time **MediaPipe Pose Landmarker** skeleton overlay for Squats and Push-ups with repetition counting and posture cues.
- **Progress & Daily Habits**: Weight progression, training volume, calorie/protein consistency charts (7d / 30d / 90d / All time), custom habits, and streak tracking.
- **PDF Export & Sharing**: Downloadable branded PDFs (Weekly Workout, Monthly Fitness Report, Meal Plan) via `jsPDF`, plus native share sheet, WhatsApp, and Email sharing.
- **Authentication & Guest Mode**: Full Supabase Auth (Sign Up, Sign In, Forgot/Reset Password, Email Verification) plus Guest Mode with local persistence and one-click Guest-to-Account data transfer.

---

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Framer Motion, Lucide React, Recharts
- **Backend & Database**: Next.js API Routes, Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **AI & Vision**: OpenAI Vision API, Google Gemini Vision API, MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`)
- **PDF**: `jsPDF`

---

## Installation & Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```

   | Variable | Required | Description |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | For Auth/DB | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For Auth/DB | Your Supabase public anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | For Account Delete | Server-only service role key |
   | `OPENAI_API_KEY` | Optional (or Gemini) | OpenAI API key for Vision & Meal Prep |
   | `GEMINI_API_KEY` | Optional (or OpenAI) | Google Gemini API key for Vision & Meal Prep |
   | `NEXT_PUBLIC_SITE_URL` | Optional | Production URL for auth callbacks |

3. **Set up Supabase Database**:
   - Create a new project in [Supabase](https://supabase.com).
   - Open the **SQL Editor** and run the migration script in `supabase/migrations/001_initial_schema.sql`.
   - This creates all 14 tables (`profiles`, `exercise_library`, `workout_plans`, `workout_days`, `workout_exercises`, `workout_sessions`, `workout_sets`, `meals`, `food_items`, `meal_plans`, `daily_habits`, `habit_logs`, `body_metrics`, `water_logs`), Row Level Security policies, and Storage buckets (`meal-photos`, `avatars`).

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Vercel Deployment

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add all environment variables from `.env.example` in **Project Settings → Environment Variables**.
4. In Supabase **Authentication → URL Configuration**, add your Vercel deployment URL (e.g., `https://your-app.vercel.app/auth/callback`) to **Redirect URLs**.
5. Deploy!
