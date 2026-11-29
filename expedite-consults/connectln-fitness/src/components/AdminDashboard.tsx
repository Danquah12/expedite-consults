"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { formatUsd } from "@/lib/plans";
import type {
  Consultation,
  ConsultationStatus,
  Enrollment,
  EnrollmentStatus,
} from "@/lib/types";

interface AdminDashboardProps {
  initialConsultations: Consultation[];
  initialEnrollments: Enrollment[];
}

const CONSULTATION_STATUSES: ConsultationStatus[] = [
  "pending",
  "scheduled",
  "completed",
  "cancelled",
];

const ENROLLMENT_STATUSES: EnrollmentStatus[] = ["pending", "active", "paused"];

const STATUS_BADGE_MAP: Record<string, string> = {
  pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  scheduled: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  cancelled: "bg-zinc-500/15 text-zinc-400 border-zinc-500/30",
  active: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  paused: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export default function AdminDashboard({
  initialConsultations,
  initialEnrollments,
}: AdminDashboardProps) {
  const [consultations, setConsultations] =
    useState<Consultation[]>(initialConsultations);
  const [enrollments, setEnrollments] =
    useState<Enrollment[]>(initialEnrollments);
  const [activeTab, setActiveTab] = useState<"consultations" | "enrollments">(
    "consultations"
  );
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const pendingCalls = consultations.filter(
    (c) => c.status === "pending" || c.status === "scheduled"
  ).length;
  const activePlans = enrollments.filter((e) => e.status === "active").length;
  const totalPipelineUsd = enrollments
    .filter((e) => e.status !== "paused")
    .reduce((acc, e) => acc + e.amountUsd, 0);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const [cRes, eRes] = await Promise.all([
        fetch("/api/consultations"),
        fetch("/api/enrollments"),
      ]);
      const cData = (await cRes.json()) as { consultations?: Consultation[] };
      const eData = (await eRes.json()) as { enrollments?: Enrollment[] };
      if (cData.consultations) setConsultations(cData.consultations);
      if (eData.enrollments) setEnrollments(eData.enrollments);
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateConsultationStatus = async (
    id: string,
    status: ConsultationStatus
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/consultations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json()) as { consultation?: Consultation };
      if (res.ok && data.consultation) {
        setConsultations((prev) =>
          prev.map((item) => (item.id === id ? data.consultation! : item))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateEnrollmentStatus = async (
    id: string,
    status: EnrollmentStatus
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/enrollments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await res.json()) as { enrollment?: Enrollment };
      if (res.ok && data.enrollment) {
        setEnrollments((prev) =>
          prev.map((item) => (item.id === id ? data.enrollment! : item))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredConsultations =
    statusFilter === "all"
      ? consultations
      : consultations.filter((c) => c.status === statusFilter);

  const filteredEnrollments =
    statusFilter === "all"
      ? enrollments
      : enrollments.filter((e) => e.status === statusFilter);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#07070A] py-10 text-white sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to ConnectLn FitCoach
            </Link>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600/20 text-red-500 ring-1 ring-red-500/30">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h1 className="font-display text-3xl font-bold uppercase tracking-tight sm:text-4xl">
                  Coach <span className="text-[#EF4444]">Command Portal</span>
                </h1>
                <p className="text-xs text-zinc-400">
                  Manage free consultation discovery calls &amp; active client
                  coaching plans
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-red-500/50 hover:bg-white/10 sm:self-auto"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-red-400 ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            Sync Live Data
          </button>
        </div>

        {/* KPI Cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#101016] p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Total Consultations</span>
              <CalendarClock className="h-4 w-4 text-red-500" />
            </div>
            <div className="mt-2 font-display text-4xl font-bold text-white">
              {consultations.length}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              {pendingCalls} awaiting or scheduled
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#101016] p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Plan Enrollments</span>
              <Users className="h-4 w-4 text-red-500" />
            </div>
            <div className="mt-2 font-display text-4xl font-bold text-white">
              {enrollments.length}
            </div>
            <div className="mt-1 text-xs text-emerald-400">
              {activePlans} active coaching clients
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#101016] p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
              <span>Enrolled Revenue</span>
              <CreditCard className="h-4 w-4 text-red-500" />
            </div>
            <div className="mt-2 font-display text-4xl font-bold text-white">
              {formatUsd(totalPipelineUsd)}
            </div>
            <div className="mt-1 text-xs text-zinc-500">
              Active &amp; pending tiers (USD)
            </div>
          </div>

          <div className="rounded-2xl border border-red-500/25 bg-gradient-to-br from-[#190B0E] to-[#101016] p-5">
            <div className="flex items-center justify-between text-xs font-medium text-red-300">
              <span>Completed Calls</span>
              <CheckCircle2 className="h-4 w-4 text-red-400" />
            </div>
            <div className="mt-2 font-display text-4xl font-bold text-white">
              {consultations.filter((c) => c.status === "completed").length}
            </div>
            <div className="mt-1 text-xs text-red-300/80">
              95% client satisfaction benchmark
            </div>
          </div>
        </div>

        {/* Tabs & Status Filter */}
        <div className="mt-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="inline-flex rounded-xl border border-white/10 bg-[#101016] p-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab("consultations");
                setStatusFilter("all");
              }}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === "consultations"
                  ? "bg-[#DC2626] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Consultations ({consultations.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("enrollments");
                setStatusFilter("all");
              }}
              className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === "enrollments"
                  ? "bg-[#DC2626] text-white"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Plan Enrollments ({enrollments.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                "all",
                ...(activeTab === "consultations"
                  ? CONSULTATION_STATUSES
                  : ENROLLMENT_STATUSES),
              ] as string[]
            ).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                  statusFilter === status
                    ? "border-red-500 bg-red-500/20 text-white"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* Records List */}
        {activeTab === "consultations" ? (
          <div className="mt-6 space-y-4">
            {filteredConsultations.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#101016] p-10 text-center text-sm text-zinc-400">
                No consultations match the selected filter.
              </div>
            ) : (
              filteredConsultations.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#101016] p-6 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-zinc-500">
                        {c.id}
                      </span>
                      <h3 className="text-base font-bold text-white">
                        {c.name}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                          STATUS_BADGE_MAP[c.status] ?? ""
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-red-400">
                      Goal: {c.goal}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {c.phone} &bull; {c.email} &bull; Slot:{" "}
                      <span className="text-zinc-200">{c.preferredSlot}</span>
                    </p>
                    {c.notes && (
                      <p className="mt-1 max-w-2xl text-xs italic text-zinc-400">
                        &ldquo;{c.notes}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {CONSULTATION_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingId === c.id || c.status === st}
                        onClick={() => handleUpdateConsultationStatus(c.id, st)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                          c.status === st
                            ? "border-red-500 bg-red-600 text-white"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30 hover:text-white disabled:opacity-50"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {filteredEnrollments.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#101016] p-10 text-center text-sm text-zinc-400">
                No plan enrollments match the selected filter.
              </div>
            ) : (
              filteredEnrollments.map((enr) => (
                <div
                  key={enr.id}
                  className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#101016] p-6 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-zinc-500">
                        {enr.id}
                      </span>
                      <h3 className="text-base font-bold text-white">
                        {enr.name}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                          STATUS_BADGE_MAP[enr.status] ?? ""
                        }`}
                      >
                        {enr.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-bold text-red-400">
                        {enr.planName}
                      </span>
                      <span className="text-zinc-500">&bull;</span>
                      <span className="capitalize text-zinc-300">
                        {enr.billingCycle}
                      </span>
                      <span className="text-zinc-500">&bull;</span>
                      <span className="font-bold text-white">
                        {formatUsd(enr.amountUsd)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      {enr.phone} &bull; {enr.email} &bull; Start:{" "}
                      <span className="text-zinc-200">{enr.startDate}</span>
                    </p>
                    <p className="text-xs text-zinc-400">
                      Goal: <span className="text-zinc-200">{enr.goal}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {ENROLLMENT_STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={updatingId === enr.id || enr.status === st}
                        onClick={() => handleUpdateEnrollmentStatus(enr.id, st)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                          enr.status === st
                            ? "border-red-500 bg-red-600 text-white"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/30 hover:text-white disabled:opacity-50"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
