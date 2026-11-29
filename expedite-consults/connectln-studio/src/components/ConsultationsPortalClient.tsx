"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  Phone,
  Search,
  Sparkles,
} from "lucide-react";
import type { ConsultationRecord, ConsultationStatus } from "@/lib/types";
import Navbar from "./Navbar";
import Footer from "./Footer";
import FloatingWidgets from "./FloatingWidgets";
import ConsultationModal from "./ConsultationModal";

interface ConsultationsPortalClientProps {
  initialConsultations: ConsultationRecord[];
}

const ALL_STATUSES: Array<"All" | ConsultationStatus> = [
  "All",
  "New",
  "In Review",
  "Scheduled",
  "Proposal Sent",
  "Archived",
];

const STATUS_STYLES: Record<ConsultationStatus, string> = {
  New: "border-[#3B6EF6]/50 bg-[#3B6EF6]/15 text-[#7BA4FF]",
  "In Review": "border-amber-500/40 bg-amber-500/15 text-amber-300",
  Scheduled: "border-[#22C55E]/40 bg-[#22C55E]/15 text-[#4ADE80]",
  "Proposal Sent": "border-purple-500/40 bg-purple-500/15 text-purple-300",
  Archived: "border-slate-600/50 bg-slate-800/50 text-slate-400",
};

export default function ConsultationsPortalClient({
  initialConsultations,
}: ConsultationsPortalClientProps) {
  const [consultations, setConsultations] =
    useState<ConsultationRecord[]>(initialConsultations);
  const [statusFilter, setStatusFilter] = useState<"All" | ConsultationStatus>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const filtered = useMemo(() => {
    return consultations.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.fullName.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.referenceCode.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [consultations, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      total: consultations.length,
      newCount: consultations.filter((c) => c.status === "New").length,
      scheduled: consultations.filter((c) => c.status === "Scheduled").length,
      proposals: consultations.filter((c) => c.status === "Proposal Sent").length,
    };
  }, [consultations]);

  const handleStatusChange = async (id: string, nextStatus: ConsultationStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/consultations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      });

      if (res.ok) {
        const data = (await res.json()) as { consultation: ConsultationRecord };
        setConsultations((prev) =>
          prev.map((item) => (item.id === id ? data.consultation : item))
        );
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const refreshConsultations = async () => {
    const res = await fetch("/api/consultations");
    if (res.ok) {
      const data = (await res.json()) as { consultations: ConsultationRecord[] };
      setConsultations(data.consultations);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] text-slate-100">
      <Navbar onOpenConsultation={() => setModalOpen(true)} />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-[#1F2430] pb-8 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7BA4FF] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to ConnectLn Studio
            </Link>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
              Client Consultation Inquiries
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Live intake pipeline persisted in <span className="font-mono text-slate-300">.data/connectln-studio.json</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#3B6EF6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2563EB]"
          >
            <Sparkles className="h-4 w-4" />
            New Consultation Entry
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              Total Inquiries
              <Inbox className="h-4 w-4 text-[#3B6EF6]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white">
              {counts.total}
            </div>
          </div>
          <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              New Leads
              <Clock className="h-4 w-4 text-[#7BA4FF]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-[#7BA4FF]">
              {counts.newCount}
            </div>
          </div>
          <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              Discovery Scheduled
              <Calendar className="h-4 w-4 text-[#22C55E]" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-[#22C55E]">
              {counts.scheduled}
            </div>
          </div>
          <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              Proposals Sent
              <CheckCircle2 className="h-4 w-4 text-purple-400" />
            </div>
            <div className="mt-2 text-3xl font-extrabold text-purple-300">
              {counts.proposals}
            </div>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="mt-8 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap gap-2">
            {ALL_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? "border-[#3B6EF6] bg-[#3B6EF6] text-white"
                    : "border-[#1F2430] bg-[#12151E] text-slate-400 hover:text-white"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search company, name, ref..."
              className="w-full rounded-full border border-[#1F2430] bg-[#12151E] py-2 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:border-[#3B6EF6] focus:outline-none"
            />
          </div>
        </div>

        {/* Inquiries List */}
        <div className="mt-6 space-y-4">
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-12 text-center text-sm text-slate-400">
              No consultation inquiries match the current filter.
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#1F2430] bg-[#12151E] p-6 transition-colors hover:border-[#2B354B]"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#7BA4FF]">
                        {item.referenceCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_STYLES[item.status]
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="rounded-full border border-[#1F2430] bg-[#0B0D12] px-2.5 py-0.5 text-[11px] text-slate-400">
                        {item.source}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-white">
                      {item.fullName}{" "}
                      <span className="text-sm font-medium text-slate-400">
                        &mdash; {item.company}
                      </span>
                    </h2>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#3B6EF6]" />
                        {item.email}
                      </span>
                      {item.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#22C55E]" />
                          {item.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {item.complexity} ({item.velocity})
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="rounded-xl border border-[#1F2430] bg-[#0B0D12] px-3.5 py-2 text-right">
                      <div className="text-[11px] text-slate-400">Est. Scope</div>
                      <div className="font-mono text-xs font-bold text-white">
                        {item.estimatedBudgetRange} &bull; {item.estimatedTimeline}
                      </div>
                    </div>

                    <select
                      aria-label={`Update status for ${item.fullName}`}
                      value={item.status}
                      disabled={updatingId === item.id}
                      onChange={(e) =>
                        handleStatusChange(
                          item.id,
                          e.target.value as ConsultationStatus
                        )
                      }
                      className="cursor-pointer rounded-xl border border-[#273042] bg-[#0B0D12] px-3 py-2 text-xs font-semibold text-white focus:border-[#3B6EF6] focus:outline-none disabled:opacity-50"
                    >
                      {(
                        [
                          "New",
                          "In Review",
                          "Scheduled",
                          "Proposal Sent",
                          "Archived",
                        ] as ConsultationStatus[]
                      ).map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="mt-4 rounded-xl border border-[#1F2430] bg-[#0B0D12] p-3.5 text-sm leading-relaxed text-slate-300">
                  {item.projectBrief}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {item.services.map((srv) => (
                      <span
                        key={srv}
                        className="rounded-md border border-[#1F2430] bg-[#0E1118] px-2.5 py-1 text-[11px] font-medium text-slate-300"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    Submitted {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      <Footer />
      <FloatingWidgets />

      <ConsultationModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          void refreshConsultations();
        }}
      />
    </div>
  );
}
