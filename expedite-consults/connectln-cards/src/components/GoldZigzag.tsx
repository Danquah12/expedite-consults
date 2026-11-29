import React from "react";

export function GoldZigzag({
  className = "",
  width = "w-full",
}: {
  className?: string;
  width?: string;
}) {
  return (
    <div className={`flex items-center justify-center gap-3.5 ${width} ${className}`}>
      <span className="h-px flex-1 bg-[#D8D0C5]" />
      <span
        className="shrink-0 text-sm leading-none text-[#B8935A] select-none"
        aria-hidden="true"
      >
        ✦
      </span>
      <span className="h-px flex-1 bg-[#D8D0C5]" />
    </div>
  );
}
