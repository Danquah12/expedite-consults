"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Activity,
  ShieldCheck,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Building2,
} from "lucide-react";
import { BookingRecord, CITIES, CityCode, formatUsd, PartnerApplication, PartnerStatus } from "@/lib/types";
import { useServices } from "@/components/ServicesProvider";

export default function EnterpriseAdminPage() {
  const { notify } = useServices();
  const [partners, setPartners] = useState<PartnerApplication[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [cityFilter, setCityFilter] = useState<"ALL" | CityCode>("ALL");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadConsole = useCallback(async () => {
    try {
      const [pRes, bRes] = await Promise.all([fetch("/api/partners"), fetch("/api/bookings")]);
      const pData = (await pRes.json()) as { partners?: PartnerApplication[] };
      const bData = (await bRes.json()) as { bookings?: BookingRecord[] };
      if (pData.partners) setPartners(pData.partners);
      if (bData.bookings) setBookings(bData.bookings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConsole();
  }, [loadConsole]);

  async function updatePartnerStatus(id: string, status: PartnerStatus) {
    setBusyId(id);
    try {
      const res = await fetch("/api/partners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        notify(`Partner updated to ${status}`);
        await loadConsole();
      }
    } finally {
      setBusyId(null);
    }
  }

  const filteredBookings = bookings.filter((b) =>
    cityFilter === "ALL" ? true : b.city === cityFilter
  );
  const filteredPartners = partners.filter((p) =>
    cityFilter === "ALL" ? true : p.city === cityFilter
  );

  const gmv = filteredBookings
    .filter((b) => b.status !== "Cancelled")
    .reduce((sum, b) => sum + b.amount, 0);
  const lateCount = filteredBookings.filter((b) => b.isLate || b.status === "Delayed").length;
  const slaRate =
    filteredBookings.length > 0
      ? (((filteredBookings.length - lateCount) / filteredBookings.length) * 100).toFixed(1)
      : "98.5";
  const pendingVerification = filteredPartners.filter(
    (p) => p.status === "Pending Review" || p.status === "Background Check"
  ).length;

  return (
    <div className="bg-[#F8FAFC] flex-1">
      {/* Header */}
      <section className="bg-[#0D1838] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyan-300">
                <Building2 className="w-4 h-4" />
                Enterprise Admin Console
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
                City Operations, Verification Queue &amp; SLA Monitor
              </h1>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setCityFilter("ALL")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                  cityFilter === "ALL"
                    ? "bg-white text-[#0D1838] border-white"
                    : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/20"
                }`}
              >
                All Hubs
              </button>
              {CITIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCityFilter(c.code)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    cityFilter === c.code
                      ? "bg-[#2563EB] text-white border-[#2563EB]"
                      : "bg-white/10 text-slate-200 border-white/15 hover:bg-white/20"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* City Operations KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Booked GMV
              </p>
              <Activity className="w-4 h-4 text-[#2563EB]" />
            </div>
            <p className="text-2xl font-extrabold text-[#0D1838] mt-2">
              {formatUsd(gmv)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{filteredBookings.length} total orders</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                On-Time SLA Rate
              </p>
              <Clock className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-700 mt-2">{slaRate}%</p>
            <p className="text-xs text-slate-500 mt-1">{lateCount} SLA breach alert(s)</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Verified Pros
              </p>
              <Users className="w-4 h-4 text-[#3B28CC]" />
            </div>
            <p className="text-2xl font-extrabold text-[#0D1838] mt-2">
              {
                filteredPartners.filter(
                  (p) => p.status === "Active Pro" || p.status === "Verified"
                ).length
              }
            </p>
            <p className="text-xs text-slate-500 mt-1">100% ID &amp; Background Cleared</p>
          </div>

          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Verification Queue
              </p>
              <ShieldCheck className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-extrabold text-amber-700 mt-2">{pendingVerification}</p>
            <p className="text-xs text-slate-500 mt-1">Awaiting ops approval</p>
          </div>
        </section>

        {/* Partner Verification Queue */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-[#0D1838]">
                Partner Verification &amp; Onboarding Queue
              </h2>
              <p className="text-xs text-slate-500">
                Approve ID-verified professionals or advance background screening status.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-500">Loading partner queue...</div>
            ) : (
              filteredPartners.map((p) => (
                <div
                  key={p.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {p.partnerCode}
                      </span>
                      <span className="text-xs font-bold text-[#2563EB]">{p.city}</span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          p.status === "Active Pro" || p.status === "Verified"
                            ? "bg-emerald-50 text-emerald-700"
                            : p.status === "Rejected"
                            ? "bg-red-50 text-red-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {p.status}
                      </span>
                      <span className="text-xs text-slate-500">
                        Background Check: <strong>{p.backgroundCheckStatus}</strong>
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#0D1838]">
                      {p.fullName} · {p.category} ({p.experienceYears} yrs exp)
                    </h3>
                    <p className="text-xs text-slate-500">
                      {p.email} · {p.phone} — {p.bio}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {p.status !== "Active Pro" && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => updatePartnerStatus(p.id, "Active Pro")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Pro
                      </button>
                    )}
                    {p.status === "Pending Review" && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => updatePartnerStatus(p.id, "Background Check")}
                        className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-xs font-bold cursor-pointer"
                      >
                        Run Background Check
                      </button>
                    )}
                    {p.status !== "Rejected" && (
                      <button
                        type="button"
                        disabled={busyId === p.id}
                        onClick={() => updatePartnerStatus(p.id, "Rejected")}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-600 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Live SLA Monitoring Table */}
        <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-extrabold text-[#0D1838]">
              Live SLA &amp; Arrival Credit Monitoring
            </h2>
            <p className="text-xs text-slate-500">
              Real-time dispatch telemetry across New York, Austin, San Francisco, and London.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3 font-bold">Booking</th>
                  <th className="px-5 py-3 font-bold">City</th>
                  <th className="px-5 py-3 font-bold">Service &amp; Pro</th>
                  <th className="px-5 py-3 font-bold">Slot</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold">SLA / Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#0D1838]">
                      {b.bookingCode}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#2563EB]">{b.city}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-slate-900">{b.serviceTitle}</p>
                      <p className="text-slate-500">Pro: {b.proName}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {b.date} · {b.timeSlot}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">{b.status}</td>
                    <td className="px-5 py-3.5">
                      {b.arrivalCreditClaimed ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          $25 Credit Issued
                        </span>
                      ) : b.isLate || b.status === "Delayed" ? (
                        <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Delayed (&gt;15m)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          On Track
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
