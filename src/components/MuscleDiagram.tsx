import React from "react";
import type { MuscleCategory } from "@/types/fitness";

export function MuscleDiagram({ category }: { category: MuscleCategory }) {
  const is = (c: MuscleCategory) => category === c || category === "Full Body";

  return (
    <div className="bg-[#202127] border border-[#2C2E38] rounded-2xl p-4 flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 180 240"
        className="w-36 h-48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label={`${category} muscle focus diagram`}
      >
        {/* Head */}
        <circle cx="90" cy="24" r="14" fill="#2D303B" stroke="#3F4352" strokeWidth="2" />
        {/* Neck */}
        <rect x="83" y="37" width="14" height="10" rx="4" fill="#2D303B" />

        {/* Shoulders */}
        <ellipse
          cx="54"
          cy="60"
          rx="14"
          ry="11"
          fill={is("Shoulders") ? "#B8F36B" : "#2D303B"}
          opacity={is("Shoulders") ? 0.9 : 1}
        />
        <ellipse
          cx="126"
          cy="60"
          rx="14"
          ry="11"
          fill={is("Shoulders") ? "#B8F36B" : "#2D303B"}
          opacity={is("Shoulders") ? 0.9 : 1}
        />

        {/* Chest / Back Torso */}
        <path
          d="M62 52 H118 L112 92 H68 Z"
          fill={is("Chest") ? "#B8F36B" : is("Back") ? "#9271FF" : "#2D303B"}
        />

        {/* Abs / Core */}
        <rect
          x="72"
          y="95"
          width="36"
          height="36"
          rx="8"
          fill={is("Abs") ? "#B8F36B" : "#282A34"}
        />

        {/* Biceps / Triceps */}
        <rect
          x="42"
          y="72"
          width="14"
          height="34"
          rx="7"
          fill={is("Biceps") ? "#B8F36B" : is("Triceps") ? "#9271FF" : "#2D303B"}
        />
        <rect
          x="124"
          y="72"
          width="14"
          height="34"
          rx="7"
          fill={is("Biceps") ? "#B8F36B" : is("Triceps") ? "#9271FF" : "#2D303B"}
        />

        {/* Forearms */}
        <rect
          x="39"
          y="109"
          width="12"
          height="32"
          rx="6"
          fill={is("Forearms") ? "#B8F36B" : "#282A34"}
        />
        <rect
          x="129"
          y="109"
          width="12"
          height="32"
          rx="6"
          fill={is("Forearms") ? "#B8F36B" : "#282A34"}
        />

        {/* Glutes / Hips */}
        <rect
          x="67"
          y="133"
          width="46"
          height="18"
          rx="8"
          fill={is("Glutes") ? "#B8F36B" : "#282A34"}
        />

        {/* Legs (Quads / Hamstrings / Calves) */}
        <rect
          x="66"
          y="153"
          width="20"
          height="46"
          rx="9"
          fill={is("Legs") ? "#B8F36B" : "#2D303B"}
        />
        <rect
          x="94"
          y="153"
          width="20"
          height="46"
          rx="9"
          fill={is("Legs") ? "#B8F36B" : "#2D303B"}
        />
        <rect
          x="68"
          y="202"
          width="16"
          height="28"
          rx="7"
          fill={is("Legs") ? "#9271FF" : "#282A34"}
        />
        <rect
          x="96"
          y="202"
          width="16"
          height="28"
          rx="7"
          fill={is("Legs") ? "#9271FF" : "#282A34"}
        />
      </svg>
      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B8F36B] mt-2">
        Focus: {category}
      </span>
    </div>
  );
}
