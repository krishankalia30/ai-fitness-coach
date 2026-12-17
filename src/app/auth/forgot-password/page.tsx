"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/Logo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured in .env.local.");
      return;
    }

    setLoading(true);
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/auth/reset-password`,
      });
      if (resetError) {
        setError(resetError.message);
      } else {
        setSent(true);
      }
    } catch {
      setError("Unable to send reset email right now.");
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

        <div className="bg-[#17181D] border border-[#262832] rounded-3xl p-6 sm:p-8 space-y-5">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#B8F36B]/15 text-[#B8F36B] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-bold text-white">Check your email</h1>
              <p className="text-sm text-[#92949F]">
                If an account exists for <strong className="text-white">{email}</strong>, we&apos;ve sent a password reset link.
              </p>
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center gap-2 text-sm text-[#B8F36B] font-semibold hover:underline"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-white">Reset Password</h1>
                <p className="text-sm text-[#92949F]">
                  Enter your email and we&apos;ll send you a secure reset link.
                </p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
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

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm hover:brightness-105 transition disabled:opacity-60"
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>

              <Link
                href="/auth/sign-in"
                className="inline-flex items-center gap-2 text-xs text-[#92949F] hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
