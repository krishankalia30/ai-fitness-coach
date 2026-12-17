"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Home,
  Utensils,
  Dumbbell,
  TrendingUp,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Camera,
  Sparkles,
  LogIn,
} from "lucide-react";
import { BrandLogo } from "@/components/Logo";
import { useFitness } from "@/lib/store";

const NAV_ITEMS = [
  { href: "/", label: "HOME", icon: Home },
  { href: "/nutrition", label: "NUTRITION", icon: Utensils },
  { href: "/workouts", label: "WORKOUTS", icon: Dumbbell },
  { href: "/progress", label: "PROGRESS", icon: TrendingUp },
  { href: "/profile", label: "PROFILE", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const { isGuest, isDemoMode, user, profile, hasGuestDataToTransfer, transferGuestDataToAccount } =
    useFitness();

  // Hide navigation shell on dedicated auth pages
  if (pathname.startsWith("/auth")) {
    return <div className="min-h-screen bg-[#101114] text-white">{children}</div>;
  }

  const isActiveRoute = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-[#101114] text-white flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-[#17181D] border-r border-[#24262F] transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#24262F]">
          <Link href="/" className="min-w-0">
            <BrandLogo collapsed={collapsed} />
          </Link>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-[#92949F] hover:text-white hover:bg-[#202127] transition-colors"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-[#B8F36B]/15 text-[#B8F36B] border border-[#B8F36B]/30"
                    : "text-[#92949F] hover:text-white hover:bg-[#202127]"
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? "text-[#B8F36B]" : ""}`} />
                {!collapsed && <span className="tracking-wide">{item.label}</span>}
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#24262F]">
            <Link
              href="/workouts/form-coach"
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                pathname.startsWith("/workouts/form-coach")
                  ? "bg-[#9271FF]/20 text-[#9271FF] border border-[#9271FF]/40"
                  : "text-[#92949F] hover:text-white hover:bg-[#202127]"
              }`}
            >
              <Camera className="w-5 h-5 shrink-0 text-[#9271FF]" />
              {!collapsed && (
                <div className="flex items-center justify-between flex-1">
                  <span>AI Form Coach</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#9271FF]/20 text-[#9271FF] font-semibold">
                    CAM
                  </span>
                </div>
              )}
            </Link>
          </div>
        </nav>

        <div className="p-3 border-t border-[#24262F] space-y-2">
          {!collapsed && isDemoMode && (
            <div className="px-3 py-2 rounded-xl bg-[#9271FF]/15 border border-[#9271FF]/30 text-xs text-[#cbbcff] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#9271FF]" />
              <span>Sample Demo Mode</span>
            </div>
          )}

          {isGuest ? (
            <Link
              href="/auth/sign-in"
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#202127] hover:bg-[#2A2C35] text-xs font-semibold text-white border border-[#2F313C] transition-colors`}
            >
              <LogIn className="w-4 h-4 text-[#B8F36B]" />
              {!collapsed && <span>Sign In / Sync Account</span>}
            </Link>
          ) : (
            <Link
              href="/profile"
              className="flex items-center gap-3 px-3 py-2 rounded-xl bg-[#202127] hover:bg-[#282A33] transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-[#B8F36B]/20 text-[#B8F36B] flex items-center justify-center font-bold text-xs shrink-0">
                {(profile.fullName || user?.email || "A").slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">{profile.fullName}</div>
                  <div className="text-[11px] text-[#92949F] truncate">{user?.email}</div>
                </div>
              )}
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-8">
        {/* Top Mobile Header */}
        <header className="md:hidden sticky top-0 z-30 h-14 px-4 bg-[#101114]/90 backdrop-blur-md border-b border-[#202127] flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            {isDemoMode && (
              <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-[#9271FF]/20 text-[#9271FF] border border-[#9271FF]/30">
                DEMO
              </span>
            )}
            {isGuest && (
              <Link
                href="/auth/sign-in"
                className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#202127] text-[#B8F36B] border border-[#2D303B]"
              >
                Sign In
              </Link>
            )}
          </div>
        </header>

        {/* Guest data transfer banner when newly signed in */}
        {hasGuestDataToTransfer && user && (
          <div className="mx-4 mt-4 md:mx-8 p-3.5 rounded-2xl bg-[#9271FF]/15 border border-[#9271FF]/35 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-white">
              <span className="font-semibold text-[#B8F36B]">Guest data detected:</span> Transfer your locally saved workouts, meals, and metrics to your account?
            </div>
            <button
              onClick={() => transferGuestDataToAccount()}
              className="px-4 py-1.5 rounded-xl bg-[#B8F36B] text-[#101114] text-xs font-bold hover:brightness-105 transition"
            >
              Transfer Now
            </button>
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 md:px-8 md:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#17181D]/95 backdrop-blur-lg border-t border-[#262832] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveRoute(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative flex flex-col items-center justify-center gap-1 text-[10px] font-semibold tracking-wider transition-colors"
              >
                {active && (
                  <motion.div
                    layoutId="mobile-nav-pill"
                    className="absolute top-1 w-10 h-1 rounded-full bg-[#B8F36B]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`w-5 h-5 ${active ? "text-[#B8F36B]" : "text-[#92949F]"}`} />
                <span className={active ? "text-[#B8F36B]" : "text-[#92949F]"}>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
