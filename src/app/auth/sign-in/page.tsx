"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, ArrowRight, Sparkles, ShieldCheck, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useFitness } from "@/lib/store";
import { BrandLogo } from "@/components/Logo";

export default function SignInPage() {
  const router = useRouter();
  const { supabaseConfigured, refreshData } = useFitness();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberSession, setRememberSession] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, or continue as Guest."
      );
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(authError.message);
      } else {
        await refreshData();
        router.push("/");
      }
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101114] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link href="/">
            <BrandLogo />
          </Link>
        </div>

        <div className="bg-[#17181D] border border-[#262832] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-white">Welcome back</h1>
            <p className="text-sm text-[#92949F]">
              Sign in to sync your workouts, nutrition logs, and progress reports.
            </p>
          </div>

          {!supabaseConfigured && (
            <div className="p-3.5 rounded-2xl bg-[#9271FF]/15 border border-[#9271FF]/35 text-xs text-[#d6ccff] flex gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#9271FF] shrink-0 mt-0.5" />
              <div>
                Supabase credentials are not configured in <code className="font-mono">.env.local</code>. You can explore everything right now using{" "}
                <strong className="text-white">Continue as Guest</strong>.
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#92949F] mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white placeholder-[#656875] focus:outline-none focus:border-[#B8F36B]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#92949F]">Password</label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs text-[#9271FF] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white placeholder-[#656875] focus:outline-none focus:border-[#B8F36B]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#92949F] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="rounded border-[#2D303B] bg-[#202127] accent-[#B8F36B]"
              />
              Remember session on this device
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#262832]" />
            <span className="px-3 text-xs text-[#92949F]">OR</span>
            <div className="flex-grow border-t border-[#262832]" />
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="w-full py-3 rounded-xl bg-[#202127] hover:bg-[#292B34] border border-[#2F313C] text-sm font-semibold text-white flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4 text-[#9271FF]" />
            Continue as Guest
          </button>

          <div className="p-3.5 rounded-2xl bg-[#202127]/70 border border-[#282A34] space-y-1.5 text-xs text-[#92949F]">
            <div className="flex items-center gap-1.5 text-white font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#B8F36B]" />
              Guest Mode vs. Account
            </div>
            <p>
              Guests can browse the full exercise library, explore sample dashboards, build local workout plans, and test meal analysis. Creating a free account unlocks cloud sync across devices, photo storage, and permanent history.
            </p>
          </div>

          <p className="text-center text-xs text-[#92949F]">
            Don&apos;t have an account?{" "}
            <Link href="/auth/sign-up" className="text-[#B8F36B] font-semibold hover:underline">
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
