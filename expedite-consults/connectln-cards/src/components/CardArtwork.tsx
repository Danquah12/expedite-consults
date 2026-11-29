import React from "react";
import type { CardOccasionId } from "@/lib/types";

const ARTWORK_LABELS: Record<CardOccasionId, string> = {
  thanksgiving: "Golden Harvest Thanksgiving fine cotton greeting card",
  christmas: "Holly and Pine Noel Christmas letterpress greeting card",
  "new-year": "Midnight Champagne Art Deco New Year's Eve greeting card",
  valentine: "Garden Rose Valentine's Day fine stationery greeting card",
  "mothers-day": "Peony Bouquet Mother's Day fine stationery greeting card",
  "fathers-day": "Heritage Coast Father's Day linen stationery greeting card",
  easter: "Spring Tulips and Daffodils Easter greeting card",
  birthday: "Confetti Jubilee Birthday celebration greeting card",
  wedding: "White Garden Rose Wedding fine stationery greeting card",
  anniversary: "Olive Branch Anniversary fine stationery greeting card",
  housewarming: "Colonial Blue Door Housewarming greeting card",
  "new-baby": "Starlight Nursery Baby Shower greeting card",
};

export function CardArtwork({
  artworkKey,
  className = "w-full h-full",
}: {
  artworkKey: CardOccasionId;
  className?: string;
}) {
  const label = ARTWORK_LABELS[artworkKey] ?? "ConnectLn Keepsake greeting card";

  return (
    <div className={`relative overflow-hidden bg-[#FAF9F7] ${className}`}>
      <img
        src={`/cards/${artworkKey}.png`}
        alt={label}
        className="h-full w-full object-cover object-center"
      />
      <div
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-[#1B2A4A]/10"
        aria-hidden="true"
      />
    </div>
  );
}
