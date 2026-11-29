"use client";

import React from "react";
import { BodyStyle, FuelType } from "@/lib/types";

interface CarArtworkProps {
  imageUrl?: string;
  make?: string;
  model?: string;
  year?: number;
  bodyStyle: BodyStyle;
  paintHex?: string;
  fuelType?: FuelType;
  className?: string;
  studioDark?: boolean;
}

const MODEL_PHOTO_MAP: Array<[RegExp, string]> = [
  [/ev6/i, "/vehicles/kia-ev6.jpg"],
  [/silverado/i, "/vehicles/chevrolet-silverado.jpg"],
  [/camry/i, "/vehicles/toyota-camry.jpg"],
  [/f-?150/i, "/vehicles/ford-f150.jpg"],
  [/model\s*3/i, "/vehicles/tesla-model-3.jpg"],
  [/model\s*y/i, "/vehicles/tesla-model-y.jpg"],
  [/cr-?v/i, "/vehicles/honda-crv.jpg"],
  [/m340i|3\s*series/i, "/vehicles/bmw-m340i.jpg"],
  [/ioniq\s*5/i, "/vehicles/hyundai-ioniq-5.jpg"],
  [/\bq5\b/i, "/vehicles/audi-q5.jpg"],
  [/cx-?5/i, "/vehicles/mazda-cx5.jpg"],
  [/rav4/i, "/vehicles/toyota-rav4.jpg"],
  [/r1s/i, "/vehicles/rivian-r1s.jpg"],
  [/gle/i, "/vehicles/mercedes-gle.jpg"],
  [/wrangler/i, "/vehicles/jeep-wrangler.jpg"],
  [/911/i, "/vehicles/porsche-911.jpg"],
];

const BODYSTYLE_FALLBACK_PHOTO: Record<BodyStyle, string> = {
  SUV: "/vehicles/toyota-rav4.jpg",
  Truck: "/vehicles/ford-f150.jpg",
  Sedan: "/vehicles/toyota-camry.jpg",
  Crossover: "/vehicles/kia-ev6.jpg",
  "Sports Car": "/vehicles/porsche-911.jpg",
  Coupe: "/vehicles/bmw-m340i.jpg",
};

function resolveVehiclePhoto(
  imageUrl: string | undefined,
  make: string | undefined,
  model: string | undefined,
  bodyStyle: BodyStyle
): string {
  if (imageUrl && imageUrl.trim()) return imageUrl;
  const searchKey = `${make || ""} ${model || ""}`.trim();
  if (searchKey) {
    for (const [rx, path] of MODEL_PHOTO_MAP) {
      if (rx.test(searchKey)) return path;
    }
  }
  return BODYSTYLE_FALLBACK_PHOTO[bodyStyle] || "/vehicles/toyota-camry.jpg";
}

export function CarArtwork({
  imageUrl,
  make,
  model,
  year,
  bodyStyle,
  className = "w-full h-full",
  studioDark = false,
}: CarArtworkProps) {
  const src = resolveVehiclePhoto(imageUrl, make, model, bodyStyle);
  const label = [year, make, model].filter(Boolean).join(" ") || `${bodyStyle} vehicle`;

  return (
    <div
      className={`relative overflow-hidden ${
        studioDark ? "bg-slate-950" : "bg-slate-100"
      } ${className}`}
    >
      <img
        src={src}
        alt={`${label} real vehicle photograph`}
        loading={studioDark ? "eager" : "lazy"}
        decoding="async"
        className="h-full w-full object-cover object-center"
      />
      {studioDark && (
        <>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/65 to-transparent" />
          <span className="absolute bottom-3 left-4 rounded-md bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            Real Vehicle Photo · Wikimedia Commons
          </span>
        </>
      )}
    </div>
  );
}
