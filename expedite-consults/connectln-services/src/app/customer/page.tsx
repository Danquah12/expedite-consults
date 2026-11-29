"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  MapPin,
  Wallet,
  ShieldCheck,
  RefreshCw,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Plus,
} from "lucide-react";
import { BookingRecord, CITIES, formatUsd } from "@/lib/types";
import { useServices } from "@/components/ServicesProvider";

const TIME_SLOT_OPTIONS = ["09:00 AM", "11:30 AM", "02:00 PM", "04:30 PM", "07:00 PM"];

function statusBadge(status: BookingRecord["status"]) {
  switch (status) {
    case "Confirmed":
      return "bg-blue-50 text-[#2563EB] border-blue-200";
    case "Partner Assigned":
      return "bg-indigo-50 text-[#3B28CC] border-indigo-200";
    case "In Progress":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "Delayed":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "Completed":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Cancelled":
      return "bg-slate-100 text-slate-500 border-slate-200";
  }
}

export default function CustomerHubPage() {
  const { notify } = useServices();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [walletCredits, setWalletCredits] = useState(50);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"active" | "past">("active");
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newSlot, setNewSlot] = useState(TIME_SLOT_OPTIONS[0]);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    try {
      const res = await fetch("/api/bookings");
      const data = (await res.json()) as {
        bookings?: BookingRecord[];
        walletCredits?: number;
      };
      if (data.bookings) setBookings(data.bookings);
      if (typeof data.walletCredits === "number") setWalletCredits(data.walletCredits);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function runBookingAction(
    id: string,
    action: "reschedule" | "cancel" | "claimCredit" | "markLate",
    extra?: { date?: string; timeSlot?: string }
  ) {
    setBusyId(id);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, ...extra }),
      });
      const data = (await res.json()) as {
        booking?: BookingRecord;
        walletCredits?: number;
        error?: string;
      };
      if (!res.ok) {
        notify(data.error || "Unable to update booking");
        return;
      }
      if (typeof data.walletCredits === "number") {
        setWalletCredits(data.walletCredits);
      }
      if (action === "claimCredit") {
        notify("$25 On-Time Arrival Credit added to your ConnectLn Wallet!");
      } else if (action === "reschedule") {
        notify("Booking time slot rescheduled.");
        setRescheduleId(null);
      } else if (action === "cancel") {
        notify("Booking cancelled.");
      } else if (action === "markLate") {
        notify("Booking flagged as delayed — eligible for $25 Arrival Credit.");
      }
      await loadBookings();
    } finally {
      setBusyId(null);
    }
  }

  const activeBookings = bookings.filter(
    (b) => b.status !== "Completed" && b.status !== "Cancelled"
  );
  const pastBookings = bookings.filter(
    (b) => b.status === "Completed" || b.status === "Cancelled"
  );
  const visibleList = tab === "active" ? activeBookings : pastBookings;

  return (
    <div className="bg-[#F8FAFC] flex-1">
      {/* Header */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Customer Hub
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0D1838] mt-1">
                Manage Bookings &amp; Arrival Protection
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Reschedule slots, track verified pros, or claim your $25 On-Time Arrival Credit.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl bg-[#0D1838] text-white px-5 py-3 flex items-center gap-3 shadow-sm">
                <Wallet className="w-5 h-5 text-cyan-300" />
                <div>
                  <p className="text-[10.5px] uppercase tracking-wider text-slate-300 font-semibold">
                    ConnectLn Wallet Credits
                  </p>
                  <p className="text-lg font-extrabold">{formatUsd(walletCredits)}</p>
                </div>
              </div>

              <Link
                href="/services"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-5 py-3.5 text-sm font-bold transition"
              >
                <Plus className="w-4 h-4" />
                Book New Service
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setTab("active")}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                tab === "active"
                  ? "bg-[#2563EB] text-white border-[#2563EB]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              Active Bookings ({activeBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("past")}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                tab === "past"
                  ? "bg-[#0D1838] text-white border-[#0D1838]"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              Past &amp; Cancelled ({pastBookings.length})
            </button>
          </div>
        </div>
      </section>

      {/* Bookings List */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-4">
        {loading ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-8 text-sm text-slate-500">
            Loading your bookings...
          </div>
        ) : visibleList.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center">
            <p className="text-base font-bold text-[#0D1838]">No bookings in this view</p>
            <p className="text-sm text-slate-500 mt-1">
              Explore 18+ local services to schedule a verified professional.
            </p>
            <Link
              href="/services"
              className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold"
            >
              Browse Services
            </Link>
          </div>
        ) : (
          visibleList.map((b) => {
            const cityName = CITIES.find((c) => c.code === b.city)?.name || b.city;
            const isRescheduling = rescheduleId === b.id;
            const canClaimCredit = (b.isLate || b.status === "Delayed") && !b.arrivalCreditClaimed;

            return (
              <div
                key={b.id}
                className="rounded-2xl bg-white border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        {b.bookingCode}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${statusBadge(
                          b.status
                        )}`}
                      >
                        {b.status}
                      </span>
                      <span className="text-xs font-semibold text-[#2563EB]">{b.category}</span>
                      {b.connectlnPlus && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3B28CC] bg-indigo-50 px-2 py-0.5 rounded-full">
                          <Sparkles className="w-3 h-3" />
                          ConnectLn Plus
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-extrabold text-[#0D1838]">{b.serviceTitle}</h2>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                        {b.date}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                        {b.timeSlot}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {b.address} ({cityName})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row lg:flex-col sm:items-center lg:items-end justify-between gap-2 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
                    <div className="lg:text-right">
                      <p className="text-xl font-extrabold text-[#0D1838]">
                        {formatUsd(b.amount)}
                      </p>
                      <p className="text-xs text-slate-500">
                        Paid via {b.paymentMode} · Pro: <span className="font-semibold text-slate-700">{b.proName}</span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* On-Time Arrival Credit Banner */}
                {canClaimCredit && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-rose-800">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Partner arrival exceeded the 15-minute On-Time window. You are eligible for a{" "}
                        <strong>$25 ConnectLn Wallet credit</strong>.
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === b.id}
                      onClick={() => runBookingAction(b.id, "claimCredit")}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 transition cursor-pointer"
                    >
                      Claim $25 Arrival Credit
                    </button>
                  </div>
                )}

                {b.arrivalCreditClaimed && (
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    {formatUsd(b.creditAmountUsd)} On-Time Arrival Credit added to your ConnectLn Wallet!
                  </div>
                )}

                {/* Reschedule Drawer */}
                {isRescheduling && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row items-end gap-3">
                    <div className="w-full sm:w-auto">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        New Date
                      </label>
                      <input
                        type="date"
                        value={newDate}
                        onChange={(e) => setNewDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="w-full sm:w-auto">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        New Time Slot
                      </label>
                      <select
                        value={newSlot}
                        onChange={(e) => setNewSlot(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                      >
                        {TIME_SLOT_OPTIONS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === b.id || !newDate}
                        onClick={() =>
                          runBookingAction(b.id, "reschedule", {
                            date: newDate,
                            timeSlot: newSlot,
                          })
                        }
                        className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-bold hover:bg-[#1D4ED8] cursor-pointer"
                      >
                        Save New Slot
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleId(null)}
                        className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Row */}
                {b.status !== "Completed" && b.status !== "Cancelled" && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-500">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Protected by ConnectLn Guarantee (up to $10,000 damage cover)
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!b.isLate && !b.arrivalCreditClaimed && (
                        <button
                          type="button"
                          disabled={busyId === b.id}
                          onClick={() => runBookingAction(b.id, "markLate")}
                          className="px-3 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition cursor-pointer"
                        >
                          Report Late Arrival
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(isRescheduling ? null : b.id);
                          setNewDate(b.date);
                          setNewSlot(b.timeSlot);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 hover:border-[#2563EB] text-xs font-semibold text-slate-700 transition cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
                        Reschedule
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b.id}
                        onClick={() => runBookingAction(b.id, "cancel")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
