"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Lock,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  Users,
  Star,
  Minus,
  Plus,
  Sparkles,
  Printer,
  Download,
  AlertTriangle,
  X,
  Building2,
} from "lucide-react";
import type { Booking, Venue, WeddingPackage } from "@/lib/types";
import { calculatePricing, formatUSD, formatRating } from "@/lib/format";
import { VenueArtwork } from "./VenueArtwork";
import { useAuth } from "./AuthContext";

interface VenueBookingClientProps {
  venue: Venue;
  packages: WeddingPackage[];
  initialPackageId?: string;
}

interface CalendarMonth {
  key: string;
  label: string;
  year: number;
  monthIndex: number; // 0-based
  daysInMonth: number;
}

const MONTHS: CalendarMonth[] = [
  { key: "2026-11", label: "November 2026", year: 2026, monthIndex: 10, daysInMonth: 30 },
  { key: "2026-12", label: "December 2026", year: 2026, monthIndex: 11, daysInMonth: 31 },
  { key: "2027-01", label: "January 2027", year: 2027, monthIndex: 0, daysInMonth: 31 },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function VenueBookingClient({
  venue,
  packages,
  initialPackageId,
}: VenueBookingClientProps) {
  const { user } = useAuth();

  const [bookedDates, setBookedDates] = useState<string[]>(venue.bookedDates);
  const [activeMonthKey, setActiveMonthKey] = useState<string>("2026-11");

  const defaultSelectedDate = useMemo(() => {
    if (!venue.bookedDates.includes("2026-11-18")) return "2026-11-18";
    for (let d = 1; d <= 30; d++) {
      const iso = `2026-11-${String(d).padStart(2, "0")}`;
      if (!venue.bookedDates.includes(iso)) return iso;
    }
    return "2026-11-21";
  }, [venue.bookedDates]);

  const [selectedDate, setSelectedDate] = useState<string>(defaultSelectedDate);

  const defaultPkg =
    packages.find((p) => p.id === initialPackageId) ??
    packages.find((p) => p.id === "pkg-gold") ??
    packages[0];

  const [selectedPackageId, setSelectedPackageId] = useState<string>(defaultPkg.id);
  const [roomsCount, setRoomsCount] = useState<number>(25);
  const [nightsCount, setNightsCount] = useState<number>(2);
  const [paymentOption, setPaymentOption] = useState<"advance25" | "full100">("advance25");

  // Confirm modal & receipt state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [coupleName, setCoupleName] = useState(user?.name || "Hannah & Liam Parker");
  const [email, setEmail] = useState(user?.email || "couple@connectln.app");
  const [phone, setPhone] = useState(user?.phone || "+1 (310) 555-0188");
  const [eventType, setEventType] = useState("Black-Tie Wedding & Reception");
  const [submitting, setSubmitting] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<Booking | null>(null);

  const activeMonth = MONTHS.find((m) => m.key === activeMonthKey) ?? MONTHS[0];
  const firstDayOffset = new Date(activeMonth.year, activeMonth.monthIndex, 1).getDay();

  const selectedPackage =
    packages.find((p) => p.id === selectedPackageId) ?? packages[0];

  const pricing = useMemo(
    () =>
      calculatePricing({
        packagePrice: selectedPackage.price,
        roomsCount,
        nightsCount,
        roomNightRate: venue.roomNightRate,
        paymentOption,
      }),
    [selectedPackage.price, roomsCount, nightsCount, venue.roomNightRate, paymentOption]
  );

  function handleMonthChange(monthKey: string) {
    setActiveMonthKey(monthKey);
    const m = MONTHS.find((item) => item.key === monthKey);
    if (!m) return;
    if (!selectedDate.startsWith(monthKey)) {
      if (monthKey === "2026-11" && !bookedDates.includes("2026-11-18")) {
        setSelectedDate("2026-11-18");
        return;
      }
      for (let d = 1; d <= m.daysInMonth; d++) {
        const iso = `${monthKey}-${String(d).padStart(2, "0")}`;
        if (!bookedDates.includes(iso)) {
          setSelectedDate(iso);
          break;
        }
      }
    }
  }

  function handleOpenConfirm() {
    setLockError(null);
    if (user) {
      setCoupleName(user.name);
      setEmail(user.email);
      setPhone(user.phone);
    }
    setConfirmOpen(true);
  }

  async function handleConfirmLock(e: React.FormEvent) {
    e.preventDefault();
    setLockError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          date: selectedDate,
          packageId: selectedPackage.id,
          roomsCount,
          nightsCount,
          paymentOption,
          coupleName,
          email,
          phone,
          eventType,
        }),
      });
      const data = await res.json();

      if (res.status === 409) {
        if (Array.isArray(data.bookedDates)) {
          setBookedDates(data.bookedDates);
        }
        setLockError(
          data.error || "This date was just locked by another couple. Please select another green date."
        );
        return;
      }

      if (!res.ok) {
        setLockError(data.error || "Unable to complete slot lock.");
        return;
      }

      if (Array.isArray(data.bookedDates)) {
        setBookedDates(data.bookedDates);
      } else {
        setBookedDates((prev) => [...prev, selectedDate]);
      }

      setConfirmOpen(false);
      setReceipt(data.booking);
    } catch {
      setLockError("Network error while communicating with ConnectLn Redlock Engine.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleDownloadReceipt() {
    if (!receipt) return;
    const content = [
      "CONNECTLN VENUES — REDLOCK SLOT CONFIRMATION RECEIPT",
      "================================================================",
      `Booking ID      : ${receipt.id}`,
      `Redlock Token   : ${receipt.redlockToken}`,
      `Status          : ${receipt.status}`,
      `Booked At       : ${new Date(receipt.createdAt).toLocaleString("en-US")}`,
      "",
      `Property        : ${receipt.venueName} (${receipt.venueCity})`,
      `Function Date   : ${receipt.date}`,
      `Event Type      : ${receipt.eventType}`,
      `Couple / Host   : ${receipt.coupleName}`,
      `Contact         : ${receipt.email} | ${receipt.phone}`,
      "",
      "ITEMIZED INVESTMENT BREAKDOWN",
      "----------------------------------------------------------------",
      `Selected Package (${receipt.packageName}) : ${formatUSD(receipt.packagePrice)}`,
      `Guest Rooms (${receipt.roomsCount} Rms x ${receipt.nightsCount} Nts) : ${formatUSD(receipt.roomsCost)}`,
      `8.875% Local & Venue Tax                 : ${formatUSD(receipt.taxAmount)}`,
      receipt.discountAmount > 0
        ? `Full-Pay 5% Privilege Discount           : -${formatUSD(receipt.discountAmount)}`
        : "",
      `Total Package Cost                       : ${formatUSD(receipt.totalCost)}`,
      `Amount Paid Now                          : ${formatUSD(receipt.amountPaidNow)}`,
      `Remaining Balance                        : ${formatUSD(receipt.remainingBalance)}`,
      "================================================================",
      "Protected by ConnectLn Redlock Slot Engine.",
    ]
      .filter(Boolean)
      .join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.id}-Redlock-Receipt.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Venue Banner Header */}
      <div className="overflow-hidden rounded-3xl border border-[#1E2A4A] bg-[#10172C]">
        <div className="grid lg:grid-cols-12">
          <div className="relative h-64 sm:h-80 lg:col-span-5 lg:h-auto">
            <VenueArtwork venueId={venue.id} priority />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10172C] via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#10172C]" />
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#070B19]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Verified Luxury Property
            </span>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
                    {venue.category}
                  </span>
                  <span className="rounded-full border border-[#1E2A4A] bg-[#070B19] px-3 py-1 text-xs font-semibold text-slate-200">
                    US ZIP {venue.zipCode} · {venue.region}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5A623]/35 bg-[#070B19] px-3 py-1 text-xs font-bold text-[#F5A623]">
                  <Star className="h-3.5 w-3.5 fill-[#F5A623]" />
                  {formatRating(venue.rating)} ({venue.reviewCount} verified reviews)
                </span>
              </div>

              <h1 className="mt-3 font-serif-luxury text-3xl font-bold text-white sm:text-4xl">
                {venue.name}
              </h1>
              <p className="mt-1 text-sm font-medium text-[#F5A623]">{venue.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#F5A623]" />
                  {venue.address}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-emerald-400" />
                  Up to {venue.maxGuests.toLocaleString("en-US")} Guests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-sky-400" />
                  {venue.totalRooms} Luxury Suites ({formatUSD(venue.roomNightRate)}/night)
                </span>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                {venue.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-[#1E2A4A] pt-4">
              {venue.amenities.map((amenity) => (
                <span
                  key={amenity}
                  className="rounded-lg border border-[#1E2A4A] bg-[#0B1022] px-2.5 py-1 text-[11px] text-slate-300"
                >
                  {amenity}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Booking Engine Grid */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* LEFT COLUMN: Live Date Availability Calendar + Package + Guest Rooms */}
        <div className="space-y-8 lg:col-span-8">
          {/* Calendar Card */}
          <section className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-4 border-b border-[#1E2A4A] pb-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-[#F5A623]" />
                  <h2 className="font-serif-luxury text-2xl font-bold text-white">
                    Live Date Availability Calendar
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Select an available date to lock your wedding function slot
                </p>
              </div>

              {/* Month Switcher Pill */}
              <div className="inline-flex rounded-xl border border-[#1E2A4A] bg-[#070B19] p-1">
                {MONTHS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => handleMonthChange(m.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeMonthKey === m.key
                        ? "bg-[#F5A623] text-[#070B19] shadow"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs">
              <span className="inline-flex items-center gap-2 text-emerald-400">
                <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                Available
              </span>
              <span className="inline-flex items-center gap-2 text-rose-400">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F43F5E]" />
                Booked / Locked
              </span>
              <span className="inline-flex items-center gap-2 text-[#F5B014]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#F5B014]" />
                Selected Date ({selectedDate})
              </span>
            </div>

            {/* 7-Column Weekday Header */}
            <div className="mt-5 grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>

            {/* 7-Column Day Grid */}
            <div className="mt-2 grid grid-cols-7 gap-2 sm:gap-2.5">
              {Array.from({ length: firstDayOffset }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-16 sm:h-20" />
              ))}

              {Array.from({ length: activeMonth.daysInMonth }).map((_, idx) => {
                const dayNumber = idx + 1;
                const isoDate = `${activeMonth.key}-${String(dayNumber).padStart(2, "0")}`;
                const isBooked = bookedDates.includes(isoDate);
                const isSelected = selectedDate === isoDate && !isBooked;

                if (isBooked) {
                  return (
                    <button
                      key={isoDate}
                      type="button"
                      disabled
                      aria-label={`${isoDate} Booked`}
                      className="flex h-16 flex-col items-center justify-center rounded-xl border border-[#F43F5E]/35 bg-[#3B1120] px-1 text-center opacity-90 cursor-not-allowed sm:h-20"
                    >
                      <span className="text-sm font-bold text-rose-200 sm:text-base">
                        {dayNumber}
                      </span>
                      <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F43F5E]">
                        Booked
                      </span>
                    </button>
                  );
                }

                if (isSelected) {
                  return (
                    <button
                      key={isoDate}
                      type="button"
                      onClick={() => setSelectedDate(isoDate)}
                      aria-pressed="true"
                      aria-label={`${isoDate} Selected`}
                      className="flex h-16 flex-col items-center justify-center rounded-xl border-2 border-[#FDE68A] bg-[#F5B014] px-1 text-center shadow-lg shadow-[#F5B014]/30 transition sm:h-20"
                    >
                      <span className="text-sm font-extrabold text-[#070B19] sm:text-base">
                        {dayNumber}
                      </span>
                      <span className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#070B19]">
                        Selected
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={isoDate}
                    type="button"
                    onClick={() => {
                      setSelectedDate(isoDate);
                      setLockError(null);
                    }}
                    aria-label={`${isoDate} Available`}
                    className="flex h-16 flex-col items-center justify-center rounded-xl border border-[#1E2A4A] bg-[#0B1022] px-1 text-center transition hover:border-[#10B981] hover:bg-[#131C36] sm:h-20"
                  >
                    <span className="text-sm font-bold text-white sm:text-base">
                      {dayNumber}
                    </span>
                    <span className="mt-0.5 text-[10px] font-semibold text-[#10B981]">
                      Available
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Choose Wedding Function Package */}
          <section className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif-luxury text-2xl font-bold text-white">
                  Choose Wedding Function Package
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  All packages include bespoke venue styling, gourmet catering &amp; dedicated wedding butler
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#131C36] px-3 py-1 text-[11px] font-semibold text-[#F5A623]">
                <Sparkles className="h-3.5 w-3.5" />
                Customizable Inclusions
              </span>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {packages.map((pkg) => {
                const active = pkg.id === selectedPackage.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      active
                        ? "border-[#F5A623] bg-[#131C36] ring-1 ring-[#F5A623]/60"
                        : "border-[#1E2A4A] bg-[#0B1022] hover:border-[#F5A623]/40"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5A623]">
                          {pkg.tier}
                        </span>
                        {active && (
                          <CheckCircle2 className="h-4 w-4 text-[#F5A623]" />
                        )}
                      </div>
                      <h3 className="mt-1.5 font-serif-luxury text-lg font-bold text-white">
                        {pkg.name}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">{pkg.idealGuests}</p>
                      <p className="mt-3 text-xl font-bold text-white">
                        {formatUSD(pkg.price)}
                      </p>
                      <ul className="mt-3 space-y-1.5 border-t border-[#1E2A4A] pt-3 text-[11px] text-slate-300">
                        {pkg.inclusions.slice(0, 3).map((inc, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Guest Rooms Block Stepper */}
            <div className="mt-6 rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Guest Rooms &amp; Suite Block ({formatUSD(venue.roomNightRate)}/rm/nt)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Reserve contiguous rooms for your wedding guests ({venue.totalRooms} max rooms)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2 rounded-xl border border-[#1E2A4A] bg-[#10172C] px-3 py-2">
                    <span className="text-xs text-slate-400">Rooms</span>
                    <button
                      type="button"
                      onClick={() => setRoomsCount((r) => Math.max(0, r - 5))}
                      className="rounded-md bg-[#070B19] p-1 text-slate-300 hover:text-white"
                      aria-label="Decrease rooms"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold text-white">
                      {roomsCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRoomsCount((r) => Math.min(venue.totalRooms, r + 5))}
                      className="rounded-md bg-[#070B19] p-1 text-slate-300 hover:text-white"
                      aria-label="Increase rooms"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-[#1E2A4A] bg-[#10172C] px-3 py-2">
                    <span className="text-xs text-slate-400">Nights</span>
                    <button
                      type="button"
                      onClick={() => setNightsCount((n) => Math.max(1, n - 1))}
                      className="rounded-md bg-[#070B19] p-1 text-slate-300 hover:text-white"
                      aria-label="Decrease nights"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold text-white">
                      {nightsCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNightsCount((n) => Math.min(5, n + 1))}
                      className="rounded-md bg-[#070B19] p-1 text-slate-300 hover:text-white"
                      aria-label="Increase nights"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT STICKY SIDEBAR: Slot Lock Summary */}
        <aside className="lg:sticky lg:top-24 lg:col-span-4">
          <div className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 shadow-2xl shadow-black/50">
            {/* Selected Function Date */}
            <div className="flex items-center justify-between rounded-2xl border border-[#1E2A4A] bg-[#0B1022] px-4 py-3.5">
              <span className="text-xs font-semibold text-slate-300">
                Selected Function Date
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F5B014]">
                <Calendar className="h-4 w-4" />
                {selectedDate}
              </span>
            </div>

            {/* PAYMENT OPTION */}
            <div className="mt-5">
              <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
                PAYMENT OPTION
              </span>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentOption("advance25")}
                  className={`rounded-xl border p-3 text-left transition ${
                    paymentOption === "advance25"
                      ? "border-[#F5A623] bg-[#131C36]"
                      : "border-[#1E2A4A] bg-[#0B1022] hover:border-[#F5A623]/40"
                  }`}
                >
                  <span className="block text-xs font-bold text-white">25% Advance</span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    Pay deposit now
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentOption("full100")}
                  className={`rounded-xl border p-3 text-left transition ${
                    paymentOption === "full100"
                      ? "border-[#F5A623] bg-[#131C36]"
                      : "border-[#1E2A4A] bg-[#0B1022] hover:border-[#F5A623]/40"
                  }`}
                >
                  <span className="block text-xs font-bold text-white">100% Full Pay</span>
                  <span className="mt-0.5 block text-[11px] text-emerald-400">
                    Save 5% Extra
                  </span>
                </button>
              </div>
            </div>

            {/* Itemized Cost Breakdown */}
            <div className="mt-6 space-y-3 border-t border-[#1E2A4A] pt-5 text-sm">
              <div className="flex items-center justify-between text-slate-300">
                <span>Selected Package</span>
                <span className="font-semibold text-white">
                  {formatUSD(selectedPackage.price)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-300">
                <span>
                  Guest Rooms ({roomsCount} Rms x {nightsCount} Nts)
                </span>
                <span className="font-semibold text-white">
                  {formatUSD(pricing.roomsCost)}
                </span>
              </div>

              <div className="flex items-center justify-between text-slate-300">
                <span>8.875% Local &amp; Venue Tax</span>
                <span className="font-semibold text-white">
                  {formatUSD(pricing.taxAmount)}
                </span>
              </div>

              {pricing.discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>Full Pay Privilege (5% Off)</span>
                  <span className="font-semibold">-{formatUSD(pricing.discountAmount)}</span>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-[#1E2A4A] pt-3 text-sm font-bold text-white">
                <span>Total Package Cost</span>
                <span>{formatUSD(pricing.totalCost)}</span>
              </div>
            </div>

            {/* Highlighted Payable Now Box */}
            <div className="mt-4 rounded-2xl border border-[#F5A623]/45 bg-[#131C36] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#F5A623]">
                  Amount Payable Now
                </span>
                <span className="text-xl font-extrabold text-[#F5B014]">
                  {formatUSD(pricing.amountPayableNow)}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-slate-300">
                {pricing.remainingBalance > 0
                  ? `Remaining balance of ${formatUSD(pricing.remainingBalance)} due 15 days before event`
                  : "100% settled upfront — zero remaining balance due later"}
              </p>
            </div>

            {lockError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/45 bg-[#3B1120] p-3 text-xs text-rose-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{lockError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenConfirm}
              disabled={bookedDates.includes(selectedDate)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3.5 text-sm font-extrabold text-[#070B19] shadow-lg shadow-[#F5A623]/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              {paymentOption === "advance25"
                ? `Pay ${formatUSD(pricing.amountPayableNow)} Deposit & Lock Slot`
                : `Pay ${formatUSD(pricing.amountPayableNow)} Full & Lock Slot`}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              <span>Protected by ConnectLn Redlock Slot Engine</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Confirm Couple Details Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Couple Details & Lock Slot"
        >
          <div className="relative w-full max-w-lg rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#1E2A4A] hover:text-white"
              aria-label="Close confirmation modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              ConnectLn Redlock Slot Acquisition
            </div>
            <h3 className="mt-1 font-serif-luxury text-2xl font-bold text-white">
              Confirm Booking for {selectedDate}
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {venue.name} · {selectedPackage.name} · Payable Now: {formatUSD(pricing.amountPayableNow)}
            </p>

            <form onSubmit={handleConfirmLock} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Couple / Family Name
                </label>
                <input
                  type="text"
                  required
                  value={coupleName}
                  onChange={(e) => setCoupleName(e.target.value)}
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Email for Receipt
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Primary Wedding Function
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                >
                  <option value="Black-Tie Wedding & Reception">Black-Tie Wedding &amp; Reception</option>
                  <option value="Welcome Gala & Rehearsal Dinner">Welcome Gala &amp; Rehearsal Dinner</option>
                  <option value="Full 2-Day Destination Buyout">Full 2-Day Destination Buyout</option>
                </select>
              </div>

              {lockError && (
                <div className="rounded-xl border border-rose-500/40 bg-[#3B1120] p-3 text-xs text-rose-200">
                  {lockError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3 text-sm font-extrabold text-[#070B19] shadow-lg transition hover:brightness-110 disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? "Acquiring Redlock & Confirming..."
                  : `Authorize ${formatUSD(pricing.amountPayableNow)} & Lock ${selectedDate}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Printable / Downloadable Redlock Receipt Modal */}
      {receipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Redlock Booking Receipt"
        >
          <div className="relative w-full max-w-xl rounded-3xl border border-emerald-500/40 bg-[#10172C] p-6 sm:p-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#1E2A4A] hover:text-white print:hidden"
              aria-label="Close receipt"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40">
                <CheckCircle2 className="h-6 w-6" />
              </span>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  SLOT LOCKED &amp; CONFIRMED
                </span>
                <h3 className="font-serif-luxury text-2xl font-bold text-white">
                  Redlock Official Receipt
                </h3>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl border border-[#1E2A4A] bg-[#070B19] p-4 text-xs">
              <div>
                <span className="text-slate-400">Booking ID</span>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#F5A623]">
                  {receipt.id}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Locked Function Date</span>
                <p className="mt-0.5 text-sm font-bold text-white">{receipt.date}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">ConnectLn Redlock Token</span>
                <p className="mt-0.5 break-all font-mono text-[11px] text-emerald-400">
                  {receipt.redlockToken}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Property</span>
                <span className="font-semibold text-white">
                  {receipt.venueName} ({receipt.venueCity})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Couple / Organizer</span>
                <span className="font-semibold text-white">{receipt.coupleName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Package ({receipt.packageName})</span>
                <span className="font-semibold text-white">
                  {formatUSD(receipt.packagePrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  Guest Rooms ({receipt.roomsCount} Rms x {receipt.nightsCount} Nts)
                </span>
                <span className="font-semibold text-white">
                  {formatUSD(receipt.roomsCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">8.875% Local &amp; Venue Tax</span>
                <span className="font-semibold text-white">
                  {formatUSD(receipt.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#1E2A4A] pt-2 text-sm font-bold text-[#F5B014]">
                <span>Amount Paid Now</span>
                <span>{formatUSD(receipt.amountPaidNow)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Remaining Balance</span>
                <span>{formatUSD(receipt.remainingBalance)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 print:hidden">
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-2.5 text-xs font-bold text-[#070B19]"
              >
                <Download className="h-4 w-4" />
                Download Receipt (.txt)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 rounded-xl border border-[#1E2A4A] bg-[#0B1022] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#F5A623]"
              >
                <Printer className="h-4 w-4" />
                Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
