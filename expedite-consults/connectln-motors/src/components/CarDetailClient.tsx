"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Fuel,
  Gauge,
  Heart,
  Loader2,
  MapPin,
  MessageSquare,
  RefreshCw,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingDown,
} from "lucide-react";
import type { NhtsaRecallItem, NhtsaRecallsResponse } from "@/lib/nhtsa";
import {
  Vehicle,
  estimateMonthlyPayment,
  formatCurrency,
  formatNumber,
} from "@/lib/types";
import { useMarketplace } from "./MarketplaceProvider";
import { CarArtwork } from "./CarArtwork";
import { DealBadge } from "./DealBadge";

interface CarDetailClientProps {
  car: Vehicle;
  similarCars: Vehicle[];
}

export function CarDetailClient({ car, similarCars }: CarDetailClientProps) {
  const {
    savedIds,
    compareIds,
    user,
    toggleSaved,
    toggleCompare,
    refreshInquiriesCount,
  } = useMarketplace();

  const isSaved = savedIds.includes(car.id);
  const isCompared = compareIds.includes(car.id);

  // Interactive Loan Calculator state
  const [downPayment, setDownPayment] = useState(Math.round(car.price * 0.1));
  const [tradeIn, setTradeIn] = useState(0);
  const [apr, setApr] = useState(6.49);
  const [termMonths, setTermMonths] = useState(60);

  const loanStats = useMemo(() => {
    const principal = Math.max(0, car.price - downPayment - tradeIn);
    const monthly = estimateMonthlyPayment(
      car.price,
      downPayment + tradeIn,
      apr,
      termMonths
    );
    const totalPaid = monthly * termMonths;
    const totalInterest = Math.max(0, totalPaid - principal);
    return { principal, monthly, totalInterest };
  }, [car.price, downPayment, tradeIn, apr, termMonths]);

  // Dealer Inquiry Form state
  const [inqName, setInqName] = useState(user?.name ?? "");
  const [inqEmail, setInqEmail] = useState(user?.email ?? "");
  const [inqPhone, setInqPhone] = useState("");
  const [preferredContact, setPreferredContact] = useState<
    "Email" | "Phone" | "Text"
  >("Email");
  const [inqMessage, setInqMessage] = useState(
    `Hi ${car.dealerName}, I'm interested in the ${car.year} ${car.make} ${car.model} (${car.trim}) listed at ${formatCurrency(
      car.price
    )}. Is it still available for a test drive?`
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const [epaSpecs, setEpaSpecs] = useState<{
    source?: string;
    epaModel?: string;
    cityMpg?: number | null;
    highwayMpg?: number | null;
    combinedMpg?: number | null;
    rangeMiles?: number | null;
    annualFuelCostUsd?: number | null;
    fuelType?: string | null;
    drive?: string | null;
    unavailable?: boolean;
  } | null>(null);
  const [nhtsaSafety, setNhtsaSafety] = useState<{
    source?: string;
    vehicleDescription?: string;
    overallRating?: string;
    frontCrashRating?: string;
    sideCrashRating?: string;
    rolloverRating?: string;
    complaintsCount?: number;
    recallsCount?: number;
    unavailable?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const q = `year=${encodeURIComponent(String(car.year))}&make=${encodeURIComponent(
      car.make
    )}&model=${encodeURIComponent(car.model)}`;

    Promise.all([
      fetch(`/api/epa/specs?${q}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/nhtsa/safety?${q}`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([epaJson, nhtsaJson]) => {
        if (!active) return;
        if (epaJson) setEpaSpecs(epaJson);
        if (nhtsaJson) setNhtsaSafety(nhtsaJson);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [car.year, car.make, car.model]);

  // Live US DOT NHTSA Safety Recalls state
  const [recallsLoading, setRecallsLoading] = useState(true);
  const [recallsError, setRecallsError] = useState("");
  const [recallsData, setRecallsData] = useState<{
    count: number;
    recalls: NhtsaRecallItem[];
    source: string;
  } | null>(null);
  const [expandedCampaigns, setExpandedCampaigns] = useState<
    Record<string, boolean>
  >({});

  const fetchRecalls = useCallback(async () => {
    setRecallsLoading(true);
    setRecallsError("");
    try {
      const qs = new URLSearchParams({
        make: car.make,
        model: car.model,
        year: String(car.year),
      });
      const res = await fetch(`/api/nhtsa/recalls?${qs.toString()}`);
      const data = (await res.json()) as Partial<NhtsaRecallsResponse> & {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setRecallsError(
          data.error ?? "Unable to load official NHTSA safety recalls."
        );
      } else {
        const items = Array.isArray(data.recalls) ? data.recalls : [];
        setRecallsData({
          count: typeof data.count === "number" ? data.count : items.length,
          recalls: items,
          source: data.source ?? "NHTSA_LIVE",
        });
        if (items.length > 0) {
          const firstKey = items[0].NHTSACampaignNumber || "recall-0";
          setExpandedCampaigns({ [firstKey]: true });
        } else {
          setExpandedCampaigns({});
        }
      }
    } catch {
      setRecallsError("Network error contacting US DOT NHTSA recalls service.");
    } finally {
      setRecallsLoading(false);
    }
  }, [car.make, car.model, car.year]);

  useEffect(() => {
    void fetchRecalls();
  }, [fetchRecalls]);

  const toggleCampaign = (key: string) => {
    setExpandedCampaigns((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    if (!inqName.trim() || !inqEmail.trim() || !inqMessage.trim()) {
      setSubmitError("Please fill in your name, email, and message.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: car.id,
          carTitle: `${car.year} ${car.make} ${car.model} ${car.trim}`,
          name: inqName.trim(),
          email: inqEmail.trim(),
          phone: inqPhone.trim(),
          preferredContact,
          message: inqMessage.trim(),
        }),
      });
      const data = (await res.json()) as {
        inquiry?: { id: string };
        error?: string;
      };
      if (!res.ok || !data.inquiry) {
        setSubmitError(data.error ?? "Unable to submit inquiry.");
      } else {
        setSubmittedId(data.inquiry.id);
        await refreshInquiriesCount();
      }
    } catch {
      setSubmitError("Network error sending inquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Price Gauge marker calculation: scale spans 75% of marketAvg to 115% of marketAvg
  const gaugeMin = Math.round(car.marketAvg * 0.78);
  const gaugeMax = Math.round(car.marketAvg * 1.15);
  const clampPct = (val: number) =>
    Math.min(96, Math.max(4, ((val - gaugeMin) / (gaugeMax - gaugeMin)) * 100));
  const pricePinPct = clampPct(car.price);
  const marketPinPct = clampPct(car.marketAvg);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/inventory"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#2563EB]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Search Inventory
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSaved(car.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              isSaved
                ? "border-rose-200 bg-rose-50 text-rose-600"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Heart
              className={`h-4 w-4 ${isSaved ? "fill-rose-500 text-rose-500" : ""}`}
            />
            {isSaved ? "Saved" : "Save"}
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(car.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
              isCompared
                ? "border-blue-200 bg-blue-50 text-[#2563EB]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isCompared ? (
              <>
                <Check className="h-4 w-4" />
                In Compare ({compareIds.length}/3)
              </>
            ) : (
              <>
                <Scale className="h-4 w-4" />
                Compare
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Visual, Price Gauge, Specs, Features */}
        <div className="lg:col-span-7 space-y-6">
          {/* Studio Showcase Card */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[16/9] w-full bg-slate-100">
              <CarArtwork
                imageUrl={car.imageUrl}
                make={car.make}
                model={car.model}
                year={car.year}
                bodyStyle={car.bodyStyle}
                paintHex={car.paintHex}
                fuelType={car.fuelType}
                studioDark
              />
              <div className="absolute left-4 top-4">
                <DealBadge rating={car.dealRating} size="md" />
              </div>
              <div className="absolute bottom-3 right-4 rounded-lg bg-slate-900/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                Studio Verified · 1/{car.photoCount || 1}
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {car.condition} · {car.bodyStyle} · {car.drivetrain}
                  </p>
                  <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">
                    {car.year} {car.make} {car.model}
                  </h1>
                  <p className="text-sm font-semibold text-slate-500">
                    {car.trim}
                  </p>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-3xl font-extrabold tracking-tight text-[#0F172A]">
                    {formatCurrency(car.price)}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    est. ${formatNumber(loanStats.monthly)}/mo with 10% down
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="h-4 w-4 text-slate-400" />
                  {formatNumber(car.mileage)} miles
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  {car.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Fuel className="h-4 w-4 text-slate-400" />
                  {car.fuelType} · {car.mpgOrRange}
                </span>
              </div>
            </div>
          </div>

          {/* ConnectLn Market Value Gauge */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                  CONNECTLN MARKET VALUE GAUGE
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-[#0F172A]">
                  {car.savings >= 0
                    ? `${formatCurrency(car.savings)} (${car.savingsPct}%) below ConnectLn Market Value`
                    : `${formatCurrency(Math.abs(car.savings))} above ConnectLn Market Value`}
                </h2>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1.5 text-xs font-extrabold text-[#047857]">
                <TrendingDown className="h-4 w-4 text-[#10B981]" />
                ConnectLn Market Value: {formatCurrency(car.marketAvg)}
              </div>
            </div>

            {/* Visual Price Gauge Bar */}
            <div className="mt-8 mb-6 relative">
              {/* Listing Price Pin */}
              <div
                className="absolute -top-7 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${pricePinPct}%` }}
              >
                <span className="rounded-md bg-[#071022] px-2 py-0.5 text-[11px] font-extrabold text-white shadow whitespace-nowrap">
                  This Car: {formatCurrency(car.price)}
                </span>
                <span className="h-2.5 w-0.5 bg-[#071022]" />
              </div>

              {/* Multi-tier color track */}
              <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="w-[32%] bg-[#10B981]" title="Great Deal Zone" />
                <div className="w-[24%] bg-[#F59E0B]" title="Good Deal Zone" />
                <div className="w-[22%] bg-slate-300" title="Fair Price Zone" />
                <div className="w-[22%] bg-red-400" title="Overpriced Zone" />
              </div>

              {/* Market Avg Pin */}
              <div
                className="absolute top-3.5 -translate-x-1/2 flex flex-col items-center"
                style={{ left: `${marketPinPct}%` }}
              >
                <span className="h-2.5 w-0.5 bg-slate-500" />
                <span className="mt-0.5 rounded bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 whitespace-nowrap">
                  Market Avg {formatCurrency(car.marketAvg)}
                </span>
              </div>

              <div className="mt-8 flex justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span className="text-[#10B981]">Great Deal</span>
                <span className="text-[#D97706]">Good Deal</span>
                <span>Fair Price</span>
                <span className="text-red-500">Overpriced</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Compared against similar {car.year} {car.make} {car.model}{" "}
              {car.trim} listings within 250 miles adjusted for{" "}
              {formatNumber(car.mileage)} miles and clean vehicle history.
            </p>
          </div>

          {/* Live Official Data & Real Market Comps */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
                  LIVE US GOVERNMENT DATA &amp; MARKET COMPS
                </p>
                <h2 className="mt-0.5 text-lg font-extrabold text-[#0F172A]">
                  Verified EPA Specs, NHTSA Safety &amp; Live US Listings
                </h2>
              </div>
              {car.msrpNew && (
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                  Original OEM MSRP: {formatCurrency(car.msrpNew)}
                </span>
              )}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                  US EPA FuelEconomy.gov LIVE
                </p>
                {epaSpecs && !epaSpecs.unavailable ? (
                  <div className="mt-2 space-y-1 text-xs text-slate-700">
                    <p className="font-bold text-[#0F172A]">
                      {epaSpecs.epaModel || `${car.year} ${car.make} ${car.model}`}
                    </p>
                    <p>
                      Combined: <strong>{epaSpecs.combinedMpg ? `${epaSpecs.combinedMpg} MPG/e` : "—"}</strong>{" "}
                      ({epaSpecs.cityMpg ?? "—"} city / {epaSpecs.highwayMpg ?? "—"} hwy)
                    </p>
                    {epaSpecs.rangeMiles && (
                      <p>EPA Range: <strong>{epaSpecs.rangeMiles} mi</strong></p>
                    )}
                    {epaSpecs.annualFuelCostUsd && (
                      <p>Est. Annual Fuel Cost: <strong>{formatCurrency(epaSpecs.annualFuelCostUsd)}/yr</strong></p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {epaSpecs ? `${car.mpgOrRange} · ${car.fuelType}` : "Loading official US EPA data..."}
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                  US NHTSA SafetyRatings LIVE
                </p>
                {nhtsaSafety && !nhtsaSafety.unavailable ? (
                  <div className="mt-2 space-y-1 text-xs text-slate-700">
                    <p className="font-bold text-[#0F172A]">
                      Overall Rating: {nhtsaSafety.overallRating}/5 Stars
                    </p>
                    <p>
                      Front: {nhtsaSafety.frontCrashRating}★ · Side: {nhtsaSafety.sideCrashRating}★ · Rollover: {nhtsaSafety.rolloverRating}★
                    </p>
                    <p>
                      NHTSA Recalls: <strong>{nhtsaSafety.recallsCount ?? 0}</strong> · Complaints: <strong>{nhtsaSafety.complaintsCount ?? 0}</strong>
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {nhtsaSafety
                      ? "Crash ratings pending or limited production trim."
                      : "Loading official NHTSA safety ratings..."}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4">
              <span className="text-xs font-bold text-slate-600">
                Cross-check live market prices:
              </span>
              <a
                href={`https://www.cars.com/shopping/results/?keyword=${encodeURIComponent(
                  `${car.year} ${car.make} ${car.model}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-blue-400 hover:text-[#2563EB]"
              >
                Cars.com <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={`https://www.autotrader.com/cars-for-sale/all-cars/${encodeURIComponent(
                  car.make.toLowerCase()
                )}/${encodeURIComponent(
                  car.model.toLowerCase().replace(/\s+/g, "-")
                )}?startYear=${car.year}&endYear=${car.year}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-blue-400 hover:text-[#2563EB]"
              >
                AutoTrader <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={`https://www.cargurus.com/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action?sourceContext=carGurusHomePageModel&searchZip=10001&query=${encodeURIComponent(
                  `${car.year} ${car.make} ${car.model}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:border-blue-400 hover:text-[#2563EB]"
              >
                CarGurus <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Vehicle Specifications & History */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              Specifications &amp; Verified History
            </h2>

            {/* History Pills */}
            <div className="mt-4 flex flex-wrap gap-2.5">
              {car.history.cleanTitle && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-1 text-xs font-bold text-[#047857]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Clean Title
                </span>
              )}
              {car.history.oneOwner && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-[#2563EB]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  1-Owner Vehicle
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {car.history.accidents === 0
                  ? "0 Reported Accidents"
                  : `${car.history.accidents} Reported Accidents`}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                {car.history.serviceRecords} Service Records
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-slate-100 pt-5 text-xs">
              <div>
                <p className="text-slate-400 font-semibold">Engine / Motor</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">{car.engine}</p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Transmission</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {car.transmission}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Drivetrain</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {car.drivetrain}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Exterior Color</p>
                <p className="mt-0.5 font-bold text-[#0F172A] inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-3 w-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: car.paintHex }}
                  />
                  {car.exteriorColor}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">Interior Color</p>
                <p className="mt-0.5 font-bold text-[#0F172A]">
                  {car.interiorColor}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold">VIN</p>
                <p className="mt-0.5 font-mono font-bold text-[#0F172A]">
                  {car.vin}
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-5">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                Notable Equipment &amp; Packages
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {car.features.map((feat) => (
                  <div
                    key={feat}
                    className="flex items-center gap-2 text-xs font-semibold text-slate-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Official US DOT NHTSA Safety Recalls Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#2563EB]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                    LIVE · US DOT NHTSA
                  </span>
                  {!recallsLoading && !recallsError && recallsData && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        recallsData.count === 0
                          ? "bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]"
                          : "bg-amber-50 border border-amber-200 text-amber-800"
                      }`}
                    >
                      {recallsData.count === 0
                        ? "0 Open Recalls"
                        : `${recallsData.count} Official Recall${
                            recallsData.count === 1 ? "" : "s"
                          }`}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-extrabold text-[#0F172A]">
                  Official US DOT NHTSA Safety Recalls
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time federal recall lookup for {car.year} {car.make}{" "}
                  {car.model}
                </p>
              </div>

              <button
                type="button"
                onClick={() => void fetchRecalls()}
                disabled={recallsLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${recallsLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            {recallsLoading ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-semibold text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                <span>
                  Querying US DOT NHTSA safety database for {car.year} {car.make}{" "}
                  {car.model}...
                </span>
              </div>
            ) : recallsError ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-red-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{recallsError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchRecalls()}
                  className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
                >
                  Retry Lookup
                </button>
              </div>
            ) : recallsData && recallsData.count === 0 ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                <div>
                  <p className="text-sm font-extrabold text-[#047857]">
                    Clean NHTSA Recall Status — 0 Campaigns Found
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-800 leading-relaxed">
                    Official US Department of Transportation NHTSA records report
                    no safety recalls for the {car.year} {car.make} {car.model}.
                  </p>
                </div>
              </div>
            ) : recallsData ? (
              <div className="mt-4 space-y-3">
                {recallsData.recalls.map((recall, idx) => {
                  const key = recall.NHTSACampaignNumber || `recall-${idx}`;
                  const isOpen = Boolean(expandedCampaigns[key]);
                  return (
                    <div
                      key={key}
                      className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50/40"
                    >
                      <button
                        type="button"
                        onClick={() => toggleCampaign(key)}
                        className="flex w-full items-start justify-between gap-3 p-4 text-left hover:bg-amber-50/80 transition-colors cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-900">
                              <ShieldAlert className="h-3 w-3" />
                              Campaign {recall.NHTSACampaignNumber || "N/A"}
                            </span>
                            {recall.ReportReceivedDate && (
                              <span className="text-[11px] font-semibold text-slate-500">
                                Reported {recall.ReportReceivedDate}
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-extrabold text-[#0F172A]">
                            {recall.Component || "Safety Component"}
                          </p>
                          {recall.Manufacturer && (
                            <p className="text-[11px] font-medium text-slate-500">
                              Manufacturer: {recall.Manufacturer}
                            </p>
                          )}
                        </div>
                        <span className="mt-0.5 inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 shrink-0">
                          {isOpen ? (
                            <>
                              Hide <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Details <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="border-t border-amber-200/80 bg-white p-4 space-y-3 text-xs leading-relaxed">
                          {recall.Summary && (
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                Summary
                              </p>
                              <p className="mt-0.5 text-slate-700">
                                {recall.Summary}
                              </p>
                            </div>
                          )}
                          {recall.Consequence && (
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-red-500">
                                Safety Consequence
                              </p>
                              <p className="mt-0.5 text-slate-700">
                                {recall.Consequence}
                              </p>
                            </div>
                          )}
                          {recall.Remedy && (
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#047857]">
                                Official Remedy
                              </p>
                              <p className="mt-0.5 text-slate-700">
                                {recall.Remedy}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Column: Auto Loan Calculator + Dealer Inquiry Form */}
        <div className="lg:col-span-5 space-y-6">
          {/* Interactive Monthly Payment Calculator */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#0F172A]">
                    Monthly Payment Calculator
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Customize down payment, APR, and term
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-[#071022] p-4 text-white flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Estimated Payment
                </p>
                <p className="text-3xl font-extrabold text-white">
                  ${formatNumber(loanStats.monthly)}
                  <span className="text-sm font-semibold text-slate-400">
                    /mo
                  </span>
                </p>
              </div>
              <div className="text-right text-xs text-slate-300">
                <p>Loan: {formatCurrency(loanStats.principal)}</p>
                <p className="text-slate-400">
                  Est. Interest: {formatCurrency(loanStats.totalInterest)}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <div className="flex justify-between font-bold text-slate-700 mb-1">
                  <span>Down Payment</span>
                  <span>{formatCurrency(downPayment)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.round(car.price * 0.5)}
                  step={500}
                  value={downPayment}
                  onChange={(e) => setDownPayment(Number(e.target.value))}
                  className="w-full accent-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    Trade-In ($)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={car.price}
                    step={500}
                    value={tradeIn}
                    onChange={(e) => setTradeIn(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    APR (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={25}
                    step={0.25}
                    value={apr}
                    onChange={(e) => setApr(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    Term
                  </label>
                  <select
                    value={termMonths}
                    onChange={(e) => setTermMonths(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value={36}>36 mos</option>
                    <option value={48}>48 mos</option>
                    <option value={60}>60 mos</option>
                    <option value={72}>72 mos</option>
                    <option value={84}>84 mos</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Dealer Inquiry Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  LISTED BY VERIFIED SELLER
                </p>
                <h2 className="text-base font-extrabold text-[#0F172A]">
                  {car.dealerName}
                </h2>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {car.dealerRating.toFixed(1)}
              </div>
            </div>

            {submittedId ? (
              <div className="mt-5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#10B981]" />
                <h3 className="mt-2 text-base font-extrabold text-[#047857]">
                  Inquiry Sent to {car.dealerName}
                </h3>
                <p className="mt-1 text-xs text-emerald-800">
                  Your message has been saved (Ref: {submittedId}). Check the
                  Messages icon in the navbar anytime to review your dealer
                  inquiries.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="mt-4 rounded-xl bg-[#047857] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Send Another Question
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="mt-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <MessageSquare className="h-4 w-4 text-[#2563EB]" />
                  Request Out-the-Door Price or Test Drive
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder="Your Full Name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={inqEmail}
                    onChange={(e) => setInqEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="tel"
                    value={inqPhone}
                    onChange={(e) => setInqPhone(e.target.value)}
                    placeholder="Phone (Optional)"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                  <select
                    value={preferredContact}
                    onChange={(e) =>
                      setPreferredContact(
                        e.target.value as "Email" | "Phone" | "Text"
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    <option value="Email">Prefer Email Reply</option>
                    <option value="Phone">Prefer Phone Call</option>
                    <option value="Text">Prefer SMS Text</option>
                  </select>
                </div>

                <textarea
                  rows={3}
                  required
                  value={inqMessage}
                  onChange={(e) => setInqMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />

                {submitError && (
                  <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending Inquiry..." : "Check Availability"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Similar Vehicles */}
      {similarCars.length > 0 && (
        <section className="mt-14 border-t border-slate-200 pt-10">
          <h2 className="text-xl font-extrabold text-[#0F172A]">
            Similar Verified Deals
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
            {similarCars.map((sim) => (
              <Link
                key={sim.id}
                href={`/cars/${sim.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-blue-300 transition-all"
              >
                <div className="aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                  <CarArtwork
                    imageUrl={sim.imageUrl}
                    make={sim.make}
                    model={sim.model}
                    year={sim.year}
                    bodyStyle={sim.bodyStyle}
                    paintHex={sim.paintHex}
                    fuelType={sim.fuelType}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <DealBadge rating={sim.dealRating} />
                  <span className="text-xs font-bold text-[#047857]">
                    Save {formatCurrency(sim.savings)}
                  </span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-[#0F172A] group-hover:text-[#2563EB]">
                  {sim.year} {sim.make} {sim.model}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatCurrency(sim.price)} · {formatNumber(sim.mileage)} mi
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
