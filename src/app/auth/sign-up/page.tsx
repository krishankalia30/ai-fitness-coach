"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Mail, Lock, ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useFitness } from "@/lib/store";
import { BrandLogo } from "@/components/Logo";

export default function SignUpPage() {
  const router = useRouter();
  const { supabaseConfigured } = useFitness();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError(
        "Supabase is not configured yet. Add your Supabase keys to .env.local or Continue as Guest."
      );
      return;
    }

    setLoading(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
      } else if (data.user && !data.session) {
        setVerificationSent(true);
      } else {
        router.push("/");
      }
    } catch {
      setError("Failed to create account. Please try again.");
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
          {verificationSent ? (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-2xl bg-[#B8F36B]/15 text-[#B8F36B] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-white">Verify your email</h1>
              <p className="text-sm text-[#92949F]">
                We sent a verification link to <strong className="text-white">{email}</strong>. Click the link in your inbox to activate your account, then sign in.
              </p>
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-white">Create your account</h1>
                <p className="text-sm text-[#92949F]">
                  Start tracking workouts, AI meal analysis, and personal records.
                </p>
              </div>

              {!supabaseConfigured && (
                <div className="p-3 rounded-xl bg-[#9271FF]/15 border border-[#9271FF]/35 text-xs text-[#d6ccff]">
                  Supabase is not configured in <code className="font-mono">.env.local</code>. You can still use the full app in Guest Mode.
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#92949F] mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white placeholder-[#656875] focus:outline-none focus:border-[#B8F36B]"
                    />
                  </div>
                </div>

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
                  <label className="block text-xs font-medium text-[#92949F] mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white placeholder-[#656875] focus:outline-none focus:border-[#B8F36B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#92949F] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white placeholder-[#656875] focus:outline-none focus:border-[#B8F36B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 transition disabled:opacity-60"
                >
                  {loading ? "Creating Account..." : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <button
                type="button"
                onClick={() => router.push("/")}
                className="w-full py-3 rounded-xl bg-[#202127] hover:bg-[#292B34] border border-[#2F313C] text-sm font-semibold text-white flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4 text-[#9271FF]" />
                Continue as Guest
              </button>

              <p className="text-center text-xs text-[#92949F]">
                Already have an account?{" "}
                <Link href="/auth/sign-in" className="text-[#B8F36B] font-semibold hover:underline">
                  Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
