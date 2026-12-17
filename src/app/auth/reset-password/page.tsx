"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/Logo";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (updateError) {
      setError(updateError.message);
    } else {
      router.push("/auth/sign-in");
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
          <h1 className="text-2xl font-bold text-white">Choose New Password</h1>
          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-300">
              {error}
            </div>
          )}
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#92949F] mb-1.5">New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white focus:outline-none focus:border-[#B8F36B]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#92949F] mb-1.5">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#92949F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#202127] border border-[#2D303B] text-sm text-white focus:outline-none focus:border-[#B8F36B]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#B8F36B] text-[#101114] font-bold text-sm"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
