"use client";

import React from "react";
import { DealRating } from "@/lib/types";

interface DealBadgeProps {
  rating: DealRating;
  size?: "sm" | "md";
}

const STYLES: Record<
  DealRating,
  { bg: string; text: string; dot: string; border: string }
> = {
  "Great Deal": {
    bg: "bg-[#ECFDF5]",
    text: "text-[#047857]",
    dot: "bg-[#10B981]",
    border: "border-[#A7F3D0]",
  },
  "Good Deal": {
    bg: "bg-[#FFFBEB]",
    text: "text-[#B45309]",
    dot: "bg-[#F59E0B]",
    border: "border-[#FDE68A]",
  },
  "Fair Price": {
    bg: "bg-slate-100",
    text: "text-slate-700",
    dot: "bg-slate-500",
    border: "border-slate-200",
  },
  Overpriced: {
    bg: "bg-red-50",
    text: "text-red-700",
    dot: "bg-red-500",
    border: "border-red-200",
  },
};

export function DealBadge({ rating, size = "sm" }: DealBadgeProps) {
  const s = STYLES[rating] ?? STYLES["Fair Price"];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold ${s.bg} ${s.text} ${s.border} ${
        size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {rating}
    </span>
  );
}
