import React from "react";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-lg text-sm"
      : size === "lg"
      ? "h-11 w-11 rounded-xl text-xl"
      : "h-9 w-9 rounded-xl text-base";

  return (
    <span
      className={`inline-flex items-center justify-center bg-white text-[#070B19] font-serif-luxury font-bold tracking-tight shadow-md shadow-black/30 ring-1 ring-white/40 ${dims}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        className="h-full w-full p-1.5"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M21 11.5C19.5 10.3 17.6 9.8 15.6 10C11.4 10.4 8.5 13.7 8.5 18C8.5 22.3 11.4 25.6 15.6 26C17.6 26.2 19.5 25.7 21 24.5"
          stroke="#070B19"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M22.5 11V25.5H28"
          stroke="#070B19"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24 8.5L26.5 6L29 8.5L26.5 11L24 8.5Z"
          fill="#F5A623"
        />
      </svg>
    </span>
  );
}
