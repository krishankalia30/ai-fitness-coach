"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Save,
  LogOut,
  Trash2,
  Lock,
  Bell,
  Camera,
  CheckCircle2,
  LogIn,
} from "lucide-react";
import { useFitness } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import type { ActivityLevel, FitnessExperience, FitnessGoal } from "@/types/fitness";

export default function ProfilePage() {
  const { profile, isLoading } = useFitness();
  return <ProfileContent key={`${profile.id}-${isLoading ? "loading" : "ready"}`} />;
}

function ProfileContent() {
  const router = useRouter();
  const {
    user,
    isGuest,
    profile,
    updateProfile,
    signOut,
  } = useFitness();

  const [fullName, setFullName] = useState(profile.fullName);
  const [age, setAge] = useState(profile.age ? String(profile.age) : "");
  const [heightCm, setHeightCm] = useState(profile.heightCm ? String(profile.heightCm) : "");
  const [weightKg, setWeightKg] = useState(profile.weightKg ? String(profile.weightKg) : "");
  const [experience, setExperience] = useState<FitnessExperience>(profile.fitnessExperience);
  const [goal, setGoal] = useState<FitnessGoal>(profile.fitnessGoal);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [dietaryText, setDietaryText] = useState(profile.dietaryPreferences.join(", "));
  const [calorieTarget, setCalorieTarget] = useState(String(profile.dailyCalorieTarget));
  const [proteinTarget, setProteinTarget] = useState(String(profile.dailyProteinTarget));
  const [unitPref, setUnitPref] = useState<"kg" | "lb">(profile.unitPreference);
  const [notifications, setNotifications] = useState(profile.notificationsEnabled);

  const [newPassword, setNewPassword] = useState("");
  const [savedBanner, setSavedBanner] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      fullName: fullName.trim() || "Athlete",
      age: age ? parseInt(age, 10) : undefined,
      heightCm: heightCm ? parseFloat(heightCm) : undefined,
      weightKg: weightKg ? parseFloat(weightKg) : undefined,
      fitnessExperience: experience,
      fitnessGoal: goal,
      activityLevel,
      dietaryPreferences: dietaryText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      dailyCalorieTarget: parseInt(calorieTarget, 10) || 2200,
      dailyProteinTarget: parseInt(proteinTarget, 10) || 150,
      unitPreference: unitPref,
      notificationsEnabled: notifications,
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (user) {
      const supabase = createClient();
      if (supabase) {
        const path = `${user.id}/avatar-${Date.now()}.jpg`;
        const { data } = await supabase.storage.from("avatars").upload(path, file);
        if (data?.path) {
          const { data: pub } = supabase.storage.from("avatars").getPublicUrl(data.path);
          await updateProfile({ avatarUrl: pub.publicUrl });
          return;
        }
      }
    }
    const reader = new FileReader();
    reader.onload = () => updateProfile({ avatarUrl: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMessage(null);
    const supabase = createClient();
    if (!supabase || !user) {
      setPasswordMessage("Sign in with a Supabase account to update your password.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMessage("Password must be at least 6 characters.");
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) setPasswordMessage(error.message);
    else {
      setPasswordMessage("Password updated successfully.");
      setNewPassword("");
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);
    const res = await fetch("/api/account/delete", { method: "POST" });
    const data = await res.json();
    if (!res.ok) {
      setDeleteError(data.message || "Unable to delete account.");
      return;
    }
    await signOut();
    router.push("/auth/sign-in");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">Profile &amp; Settings</h1>
          <p className="text-sm text-[#92949F]">
            Manage your body stats, fitness goals, macro targets, and account security.
          </p>
        </div>

        {isGuest ? (
          <Link
            href="/auth/sign-in"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold"
          >
            <LogIn className="w-4 h-4" /> Sign In / Create Account
          </Link>
        ) : (
          <button
            onClick={signOut}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-xs font-bold text-white hover:bg-[#2A2C36]"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        )}
      </div>

      {/* Avatar & Identity Card */}
      <div className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 flex flex-wrap items-center gap-5">
        <div className="relative">
          {profile.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatarUrl}
              alt="Profile avatar"
              className="w-20 h-20 rounded-full object-cover border-2 border-[#B8F36B]"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-[#202127] border-2 border-[#2D303B] flex items-center justify-center">
              <User className="w-8 h-8 text-[#B8F36B]" />
            </div>
          )}
          <label className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-[#B8F36B] text-[#101114] cursor-pointer">
            <Camera className="w-3.5 h-3.5" />
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>
        <div>
          <h2 className="text-lg font-bold text-white">{profile.fullName}</h2>
          <p className="text-xs text-[#92949F]">
            {user?.email || "Guest Mode (Local Storage)"}
          </p>
        </div>
      </div>

      {savedBanner && (
        <div className="p-3.5 rounded-2xl bg-[#B8F36B]/15 border border-[#B8F36B]/35 text-xs font-bold text-[#B8F36B] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Profile settings saved!
        </div>
      )}

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-[#17181D] border border-[#24262F] rounded-3xl p-6 space-y-5 text-xs"
      >
        <h3 className="text-base font-bold text-white">Personal Metrics &amp; Goals</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="text-[#92949F] block mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Age</label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Unit Preference</label>
            <select
              value={unitPref}
              onChange={(e) => setUnitPref(e.target.value as "kg" | "lb")}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            >
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Height (cm)</label>
            <input
              type="number"
              step="0.1"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Weight ({unitPref})</label>
            <input
              type="number"
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Daily Calorie Target</label>
            <input
              type="number"
              value={calorieTarget}
              onChange={(e) => setCalorieTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Daily Protein Target (g)</label>
            <input
              type="number"
              value={proteinTarget}
              onChange={(e) => setProteinTarget(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[#92949F] block mb-1">Fitness Experience</label>
            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value as FitnessExperience)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Fitness Goal</label>
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            >
              <option value="weight_loss">Weight Loss</option>
              <option value="muscle_building">Muscle Building</option>
              <option value="strength_improvement">Strength Improvement</option>
              <option value="general_fitness">General Fitness</option>
              <option value="endurance">Endurance</option>
            </select>
          </div>
          <div>
            <label className="text-[#92949F] block mb-1">Activity Level</label>
            <select
              value={activityLevel}
              onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            >
              <option value="sedentary">Sedentary</option>
              <option value="light">Lightly Active</option>
              <option value="moderate">Moderately Active</option>
              <option value="active">Active</option>
              <option value="very_active">Very Active</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-[#92949F] block mb-1">
            Dietary Preferences (comma-separated)
          </label>
          <input
            type="text"
            value={dietaryText}
            onChange={(e) => setDietaryText(e.target.value)}
            placeholder="e.g. High Protein, Mediterranean, Dairy-Free"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
          />
        </div>

        <label className="flex items-center gap-2.5 text-white cursor-pointer">
          <input
            type="checkbox"
            checked={notifications}
            onChange={(e) => setNotifications(e.target.checked)}
            className="accent-[#B8F36B]"
          />
          <Bell className="w-4 h-4 text-[#9271FF]" />
          <span>Enable workout &amp; hydration reminders</span>
        </label>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] font-bold inline-flex items-center gap-2 hover:brightness-105 transition"
        >
          <Save className="w-4 h-4" /> Save Profile
        </button>
      </form>

      {/* Password & Danger Zone */}
      {!isGuest && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <form
            onSubmit={handlePasswordUpdate}
            className="bg-[#17181D] border border-[#24262F] rounded-3xl p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#9271FF]" /> Update Password
            </h3>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-white"
            />
            {passwordMessage && <p className="text-[#B8F36B]">{passwordMessage}</p>}
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#202127] border border-[#2D303B] text-white font-bold"
            >
              Update Password
            </button>
          </form>

          <div className="bg-[#17181D] border border-red-500/25 rounded-3xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-red-400 flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> Delete Account
            </h3>
            <p className="text-[#92949F]">
              Permanently remove your account and all synced workout &amp; nutrition records.
            </p>
            {deleteError && <p className="text-red-300">{deleteError}</p>}
            {deleteConfirm ? (
              <div className="flex gap-2">
                <button
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold"
                >
                  Confirm Delete
                </button>
                <button
                  onClick={() => setDeleteConfirm(false)}
                  className="px-4 py-2 rounded-xl bg-[#202127] text-white"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setDeleteConfirm(true)}
                className="px-4 py-2 rounded-xl bg-red-500/15 text-red-300 font-bold"
              >
                Delete My Account
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
