"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  DollarSign,
  Factory,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { NhtsaVinResponse } from "@/lib/nhtsa";
import {
  BodyStyle,
  Drivetrain,
  FuelType,
  Vehicle,
  computeDealRating,
  formatCurrency,
} from "@/lib/types";
import { CarArtwork } from "./CarArtwork";
import { DealBadge } from "./DealBadge";

const PAINT_SWATCHES = [
  { name: "Cobalt Blue", hex: "#2563EB" },
  { name: "Midnight Navy", hex: "#1E293B" },
  { name: "Glacier Steel", hex: "#2B547E" },
  { name: "Crimson Red", hex: "#B91C1C" },
  { name: "Sonic Gray", hex: "#64748B" },
  { name: "Pearl White", hex: "#CBD5E1" },
];

const SAMPLE_VIN = "5YJ3E1EA7MF000001";

function formatMakeLabel(rawMake: string): string {
  const trimmed = rawMake.trim();
  if (!trimmed) return "";
  const upper = trimmed.toUpperCase();
  if (["BMW", "GMC", "RAM", "BYD"].includes(upper)) return upper;
  return trimmed
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function mapBodyStyleFromNhtsa(
  bodyClass: string,
  vehicleType: string
): BodyStyle | null {
  const combined = `${bodyClass} ${vehicleType}`.toLowerCase();
  if (!combined.trim()) return null;
  if (combined.includes("pickup") || combined.includes("truck")) return "Truck";
  if (combined.includes("crossover") || combined.includes("cuv"))
    return "Crossover";
  if (
    combined.includes("suv") ||
    combined.includes("sport utility") ||
    combined.includes("multipurpose passenger")
  ) {
    return "SUV";
  }
  if (combined.includes("convertible") || combined.includes("roadster")) {
    return "Sports Car";
  }
  if (combined.includes("coupe")) return "Coupe";
  if (
    combined.includes("sedan") ||
    combined.includes("saloon") ||
    combined.includes("hatchback") ||
    combined.includes("liftback") ||
    combined.includes("wagon")
  ) {
    return "Sedan";
  }
  return null;
}

function mapFuelTypeFromNhtsa(fuelPrimary: string): FuelType | null {
  const f = fuelPrimary.toLowerCase();
  if (!f) return null;
  if (f.includes("hybrid") || f.includes("plug-in")) return "Hybrid";
  if (f.includes("electric")) return "Electric";
  if (f.includes("diesel")) return "Diesel";
  if (f.includes("gas") || f.includes("flex") || f.includes("petrol")) {
    return "Gasoline";
  }
  return null;
}

function mapDrivetrainFromNhtsa(driveType: string): Drivetrain | null {
  const d = driveType.toLowerCase();
  if (!d) return null;
  if (d.includes("awd") || d.includes("all-wheel") || d.includes("all wheel")) {
    return "AWD";
  }
  if (d.includes("4wd") || d.includes("4x4") || d.includes("four-wheel")) {
    return "4WD";
  }
  if (
    d.includes("rwd") ||
    d.includes("rear-wheel") ||
    d.includes("rear wheel")
  ) {
    return "RWD";
  }
  if (
    d.includes("fwd") ||
    d.includes("front-wheel") ||
    d.includes("front wheel")
  ) {
    return "FWD";
  }
  return null;
}

export function SellWizardClient() {
  const [year, setYear] = useState(2022);
  const [make, setMake] = useState("Honda");
  const [model, setModel] = useState("Accord");
  const [trim, setTrim] = useState("Sport 2.0T");
  const [mileage, setMileage] = useState(24000);
  const [bodyStyle, setBodyStyle] = useState<BodyStyle>("Sedan");
  const [drivetrain, setDrivetrain] = useState<Drivetrain>("FWD");
  const [fuelType, setFuelType] = useState<FuelType>("Gasoline");
  const [conditionTier, setConditionTier] = useState<
    "Excellent" | "Good" | "Fair"
  >("Excellent");
  const [location, setLocation] = useState("Chicago, IL");
  const [paintHex, setPaintHex] = useState("#2563EB");
  const [exteriorColor, setExteriorColor] = useState("Cobalt Blue");
  const [sellerName, setSellerName] = useState("");
  const [askingPrice, setAskingPrice] = useState(26800);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdCar, setCreatedCar] = useState<Vehicle | null>(null);

  // Live NHTSA VIN Decoder state
  const [vinInput, setVinInput] = useState("");
  const [vinLoading, setVinLoading] = useState(false);
  const [vinError, setVinError] = useState("");
  const [vinResult, setVinResult] = useState<NhtsaVinResponse | null>(null);
  const [showVinRecalls, setShowVinRecalls] = useState(false);

  const decodeVin = async (overrideVin?: string) => {
    const targetVin = (overrideVin ?? vinInput).trim().toUpperCase();
    setVinInput(targetVin);
    setVinError("");

    if (!targetVin) {
      setVinError("Enter a 17-character VIN to decode.");
      return;
    }

    setVinLoading(true);
    try {
      const res = await fetch(
        `/api/nhtsa/vin?vin=${encodeURIComponent(targetVin)}`
      );
      const data = (await res.json()) as
        | NhtsaVinResponse
        | { ok: false; error?: string };

      if (!res.ok || !data.ok) {
        setVinError(
          (!data.ok && data.error) || "Unable to decode VIN from US DOT NHTSA."
        );
        return;
      }

      setVinResult(data);
      setShowVinRecalls(false);

      const d = data.decoded;
      const parsedYear = Number(d.ModelYear);
      if (Number.isFinite(parsedYear) && parsedYear >= 1980 && parsedYear <= 2027) {
        setYear(parsedYear);
      }
      if (d.Make) setMake(formatMakeLabel(d.Make));
      if (d.Model) setModel(d.Model);
      if (d.Trim) setTrim(d.Trim);

      const mappedBody = mapBodyStyleFromNhtsa(d.BodyClass, d.VehicleType);
      if (mappedBody) setBodyStyle(mappedBody);

      const mappedFuel = mapFuelTypeFromNhtsa(d.FuelTypePrimary);
      if (mappedFuel) setFuelType(mappedFuel);

      const mappedDrive = mapDrivetrainFromNhtsa(d.DriveType);
      if (mappedDrive) setDrivetrain(mappedDrive);
    } catch {
      setVinError("Network error contacting US DOT NHTSA VIN decoder.");
    } finally {
      setVinLoading(false);
    }
  };

  // Instant ConnectLn Valuation Algorithm
  const valuation = useMemo(() => {
    const baseByBody: Record<BodyStyle, number> = {
      Truck: 44000,
      "Sports Car": 41000,
      SUV: 34500,
      Crossover: 36000,
      Coupe: 33000,
      Sedan: 29500,
    };

    const fuelBonus: Record<FuelType, number> = {
      Electric: 4200,
      Hybrid: 2400,
      Diesel: 3800,
      Gasoline: 0,
    };

    const driveBonus = drivetrain === "AWD" || drivetrain === "4WD" ? 2200 : 0;
    const ageYears = Math.max(0, 2026 - year);
    const depreciationFactor = Math.pow(0.91, ageYears);
    const mileagePenalty = Math.round((mileage / 1000) * 145);
    const conditionMult =
      conditionTier === "Excellent"
        ? 1.05
        : conditionTier === "Good"
        ? 1.0
        : 0.92;

    const rawMarket =
      (baseByBody[bodyStyle] + fuelBonus[fuelType] + driveBonus) *
        depreciationFactor *
        conditionMult -
      mileagePenalty;

    const estimatedMarketAvg = Math.max(8500, Math.round(rawMarket / 100) * 100);
    const greatDealTarget = Math.round((estimatedMarketAvg * 0.89) / 100) * 100;
    const { dealRating, savings, savingsPct } = computeDealRating(
      askingPrice,
      estimatedMarketAvg
    );

    return {
      estimatedMarketAvg,
      greatDealTarget,
      dealRating,
      savings,
      savingsPct,
    };
  }, [year, bodyStyle, fuelType, drivetrain, mileage, conditionTier, askingPrice]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!make.trim() || !model.trim()) {
      setError("Please enter both vehicle make and model.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          make: make.trim(),
          model: model.trim(),
          trim: trim.trim(),
          price: askingPrice,
          marketAvg: valuation.estimatedMarketAvg,
          mileage,
          location: location.trim(),
          bodyStyle,
          drivetrain,
          fuelType,
          paintHex,
          exteriorColor,
          sellerName: sellerName.trim() || "Private Seller · ConnectLn Verified",
        }),
      });
      const data = (await res.json()) as { car?: Vehicle; error?: string };
      if (!res.ok || !data.car) {
        setError(data.error ?? "Failed to publish vehicle listing.");
      } else {
        setCreatedCar(data.car);
      }
    } catch {
      setError("Network error publishing listing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (createdCar) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#A7F3D0] bg-white p-8 shadow-lg text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#10B981]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-extrabold uppercase tracking-[0.18em] text-[#10B981]">
            LISTING LIVE ON CONNECTLN MOTORS
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            {createdCar.year} {createdCar.make} {createdCar.model} Published!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your vehicle is now live in the ConnectLn Motors marketplace with an
            algorithmic{" "}
            <span className="font-bold text-[#0F172A]">
              {createdCar.dealRating}
            </span>{" "}
            badge at {formatCurrency(createdCar.price)}.
          </p>

          <div className="mx-auto mt-6 max-w-md overflow-hidden rounded-2xl border border-slate-200">
            <CarArtwork
              imageUrl={createdCar.imageUrl}
              make={createdCar.make}
              model={createdCar.model}
              year={createdCar.year}
              bodyStyle={createdCar.bodyStyle}
              paintHex={createdCar.paintHex}
              fuelType={createdCar.fuelType}
            />
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/cars/${createdCar.id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              View Live Listing
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/inventory"
              className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-3 text-sm font-bold text-[#0F172A] hover:bg-slate-100"
            >
              Browse Inventory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Navy Top Banner */}
      <section className="bg-[#071022] py-10 text-white border-b border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 border border-blue-500/30 px-3 py-1 text-xs font-bold text-blue-300">
            <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
            CONNECTLN INSTANT VALUATION &amp; LISTING WIZARD
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Sell Your Car at ConnectLn Market Value
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Enter your vehicle specs to get a real-time ConnectLn Market Value
            estimate, preview your Deal Rating badge, and publish straight to
            verified buyers.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        {/* Live NHTSA VIN Decoder Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#2563EB]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  LIVE · US DOT NHTSA
                </span>
                <span className="text-[11px] font-semibold text-slate-400">
                  Instant VIN Verification &amp; Recall Scan
                </span>
              </div>
              <h2 className="mt-1.5 text-lg font-extrabold text-[#0F172A]">
                Live NHTSA VIN Decoder
              </h2>
              <p className="text-xs text-slate-500">
                Decode any 17-character VIN straight from US DOT NHTSA to
                verify assembly plant, powertrain specs, safety recalls, and
                auto-fill your listing below.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void decodeVin(SAMPLE_VIN)}
              disabled={vinLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-bold text-[#2563EB] hover:bg-blue-100/70 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
              Try Sample VIN: {SAMPLE_VIN} (2021 Tesla Model 3)
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                maxLength={17}
                value={vinInput}
                onChange={(e) => setVinInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void decodeVin();
                  }
                }}
                placeholder="Enter 17-character VIN (e.g. 5YJ3E1EA7MF000001)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 font-mono text-sm font-bold tracking-wider text-[#0F172A] uppercase focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => void decodeVin()}
              disabled={vinLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#071022] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {vinLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Decoding VIN...
                </>
              ) : (
                <>
                  <Cpu className="h-4 w-4 text-[#10B981]" />
                  Decode VIN Live
                </>
              )}
            </button>
          </div>

          {vinError && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {vinError}
            </p>
          )}

          {vinResult && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[#071022] px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {vinResult.vin}
                  </span>
                  <span className="text-sm font-extrabold text-[#0F172A]">
                    {[
                      vinResult.decoded.ModelYear,
                      formatMakeLabel(vinResult.decoded.Make),
                      vinResult.decoded.Model,
                      vinResult.decoded.Trim,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-1 text-[11px] font-bold text-[#047857]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    Auto-filled Form Specs
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowVinRecalls((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                      vinResult.recalls.count === 0
                        ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    {vinResult.recalls.count === 0 ? (
                      <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    )}
                    {vinResult.recalls.count === 0
                      ? "0 NHTSA Recalls"
                      : `${vinResult.recalls.count} NHTSA Recall${
                          vinResult.recalls.count === 1 ? "" : "s"
                        }`}
                    {vinResult.recalls.count > 0 &&
                      (showVinRecalls ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      ))}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-white border border-slate-200/80 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Factory className="h-3 w-3" />
                    Assembly Plant
                  </p>
                  <p className="mt-0.5 font-bold text-[#0F172A]">
                    {[
                      vinResult.decoded.PlantCity,
                      vinResult.decoded.PlantCountry,
                    ]
                      .filter(Boolean)
                      .join(", ") || "Not Specified"}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-slate-200/80 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Powertrain / Engine
                  </p>
                  <p className="mt-0.5 font-bold text-[#0F172A]">
                    {[
                      vinResult.decoded.FuelTypePrimary,
                      vinResult.decoded.EngineCylinders
                        ? `${vinResult.decoded.EngineCylinders}-Cyl`
                        : "",
                      vinResult.decoded.DisplacementL
                        ? `${vinResult.decoded.DisplacementL}L`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Not Specified"}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-slate-200/80 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Body &amp; Drive
                  </p>
                  <p className="mt-0.5 font-bold text-[#0F172A]">
                    {[
                      vinResult.decoded.BodyClass,
                      vinResult.decoded.DriveType,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Not Specified"}
                  </p>
                </div>

                <div className="rounded-lg bg-white border border-slate-200/80 p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Manufacturer
                  </p>
                  <p className="mt-0.5 font-bold text-[#0F172A] truncate">
                    {vinResult.decoded.Manufacturer || "Not Specified"}
                  </p>
                </div>
              </div>

              {showVinRecalls && vinResult.recalls.items.length > 0 && (
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                    Official NHTSA Recall Campaigns ({vinResult.recalls.count})
                  </p>
                  <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                    {vinResult.recalls.items.map((rec, i) => (
                      <div
                        key={rec.NHTSACampaignNumber || `vin-rec-${i}`}
                        className="rounded-lg border border-amber-200 bg-white p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-mono font-extrabold text-amber-900">
                            {rec.NHTSACampaignNumber}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {rec.ReportReceivedDate}
                          </span>
                        </div>
                        <p className="mt-1 font-bold text-[#0F172A]">
                          {rec.Component}
                        </p>
                        {rec.Summary && (
                          <p className="mt-1 text-slate-600 leading-relaxed">
                            {rec.Summary}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
          >
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              1. Vehicle Details &amp; Pricing
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Year
                </label>
                <input
                  type="number"
                  min={1980}
                  max={2027}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Make
                </label>
                <input
                  type="text"
                  required
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  placeholder="Honda"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Model
                </label>
                <input
                  type="text"
                  required
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Accord"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Trim
                </label>
                <input
                  type="text"
                  value={trim}
                  onChange={(e) => setTrim(e.target.value)}
                  placeholder="EX-L"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Body Style
                </label>
                <select
                  value={bodyStyle}
                  onChange={(e) => setBodyStyle(e.target.value as BodyStyle)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                >
                  <option value="SUV">SUV</option>
                  <option value="Crossover">Crossover</option>
                  <option value="Sedan">Sedan</option>
                  <option value="Truck">Truck</option>
                  <option value="Sports Car">Sports Car</option>
                  <option value="Coupe">Coupe</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Drivetrain
                </label>
                <select
                  value={drivetrain}
                  onChange={(e) => setDrivetrain(e.target.value as Drivetrain)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                >
                  <option value="AWD">AWD</option>
                  <option value="4WD">4WD</option>
                  <option value="FWD">FWD</option>
                  <option value="RWD">RWD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Fuel Type
                </label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value as FuelType)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                >
                  <option value="Gasoline">Gasoline</option>
                  <option value="Electric">Electric</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Diesel">Diesel</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Mileage
                </label>
                <input
                  type="number"
                  min={0}
                  max={300000}
                  step={500}
                  value={mileage}
                  onChange={(e) => setMileage(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Condition
                </label>
                <select
                  value={conditionTier}
                  onChange={(e) =>
                    setConditionTier(
                      e.target.value as "Excellent" | "Good" | "Fair"
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                >
                  <option value="Excellent">Excellent (Clean)</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  City, State
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
                />
              </div>
            </div>

            {/* Paint Swatch Picker */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">
                Exterior Paint Color:{" "}
                <span className="text-[#0F172A]">{exteriorColor}</span>
              </label>
              <div className="flex flex-wrap gap-2.5">
                {PAINT_SWATCHES.map((sw) => (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => {
                      setPaintHex(sw.hex);
                      setExteriorColor(sw.name);
                    }}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                      paintHex === sw.hex
                        ? "border-[#2563EB] bg-blue-50 text-[#2563EB]"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: sw.hex }}
                    />
                    {sw.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Asking Price + Quick Suggest */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Your Asking Price ($)
                </label>
                <button
                  type="button"
                  onClick={() => setAskingPrice(valuation.greatDealTarget)}
                  className="text-xs font-bold text-[#047857] hover:underline"
                >
                  Set to Great Deal Target ({formatCurrency(valuation.greatDealTarget)})
                </button>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="relative flex-1">
                  <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="number"
                    min={1500}
                    max={500000}
                    step={100}
                    required
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2.5 text-lg font-extrabold text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <DealBadge rating={valuation.dealRating} size="md" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Seller Display Name (Optional)
              </label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="Private Seller · Chicago"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#0F172A]"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#2563EB] py-3.5 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting ? "Publishing Listing..." : "Publish Vehicle to ConnectLn Motors"}
            </button>
          </form>

          {/* Right: Live Instant Valuation Card */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                  <TrendingUp className="h-4 w-4" />
                  LIVE CONNECTLN VALUATION
                </span>
                <DealBadge rating={valuation.dealRating} />
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                <CarArtwork
                  make={make}
                  model={model}
                  year={year}
                  bodyStyle={bodyStyle}
                  paintHex={paintHex}
                  fuelType={fuelType}
                />
              </div>

              <div className="mt-4">
                <p className="text-xs font-semibold text-slate-500">
                  Preview Listing
                </p>
                <h3 className="text-xl font-extrabold text-[#0F172A]">
                  {year} {make || "Make"} {model || "Model"}
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  {trim || "Standard"} · {drivetrain} · {fuelType}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    ConnectLn Market Value
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#0F172A]">
                    {formatCurrency(valuation.estimatedMarketAvg)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#047857]">
                    Great Deal Target
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#047857]">
                    {formatCurrency(valuation.greatDealTarget)}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-[#071022] p-4 text-white">
                <p className="text-xs text-slate-300">
                  At{" "}
                  <span className="font-extrabold text-white">
                    {formatCurrency(askingPrice)}
                  </span>
                  , your listing will be graded{" "}
                  <span className="font-extrabold text-[#10B981]">
                    {valuation.dealRating}
                  </span>{" "}
                  (
                  {valuation.savings >= 0
                    ? `${formatCurrency(valuation.savings)} / ${valuation.savingsPct}% below market`
                    : `${formatCurrency(Math.abs(valuation.savings))} above market`}
                  ).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
