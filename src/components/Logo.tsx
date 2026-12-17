import React from "react";

export function BrandMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="AI Fitness Coach Logo"
    >
      <rect width="128" height="128" rx="30" fill="#17181D" />
      <rect x="3" y="3" width="122" height="122" rx="27" stroke="#2A2C35" strokeWidth="2" />
      <path
        d="M32 66H45L54 38L71 91L81 56L88 66H97"
        stroke="#B8F36B"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="96" cy="36" r="10" fill="#9271FF" />
      <path d="M96 31V41M91 36H101" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function BrandLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <BrandMark className="w-9 h-9 shrink-0" />
      {!collapsed && (
        <div className="min-w-0">
          <div className="text-sm font-bold tracking-tight text-white truncate">
            AI Fitness Coach
          </div>
          <div className="text-[11px] text-[#92949F] truncate">
            Your Personal AI Fitness Partner
          </div>
        </div>
      )}
    </div>
  );
}
