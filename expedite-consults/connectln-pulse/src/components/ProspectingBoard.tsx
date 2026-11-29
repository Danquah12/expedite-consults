"use client";

import React, { useState } from "react";
import { Plus, ExternalLink, DollarSign, X } from "lucide-react";
import type { ProspectLead, ProspectStage } from "@/lib/types";

interface ProspectingBoardProps {
  initialProspects: ProspectLead[];
}

const STAGES: ProspectStage[] = ["New Lead", "Outreach Sent", "Audit Call", "Proposal", "Won"];

export default function ProspectingBoard({ initialProspects }: ProspectingBoardProps) {
  const [prospects, setProspects] = useState<ProspectLead[]>(initialProspects);
  const [modalOpen, setModalOpen] = useState(false);
  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [website, setWebsite] = useState("");
  const [dealValueUsd, setDealValueUsd] = useState("4500");
  const [auditNote, setAuditNote] = useState("");

  const totalPipeline = prospects.reduce((acc, p) => acc + p.dealValueUsd, 0);

  const handleStageChange = async (id: string, stage: ProspectStage) => {
    setProspects((prev) => prev.map((p) => (p.id === id ? { ...p, stage } : p)));
    const res = await fetch("/api/prospects", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, stage }),
    });
    if (res.ok) {
      const data = (await res.json()) as { prospects: ProspectLead[] };
      setProspects(data.prospects);
    }
  };

  const handleAddProspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    const res = await fetch("/api/prospects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company,
        contactName,
        website,
        dealValueUsd: Number(dealValueUsd) || 3500,
        auditNote,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { prospects: ProspectLead[] };
      setProspects(data.prospects);
      setCompany("");
      setContactName("");
      setWebsite("");
      setAuditNote("");
      setModalOpen(false);
    }
  };

  const stagePillColor = (stage: ProspectStage) => {
    switch (stage) {
      case "Won":
        return "border-emerald-500/25 bg-emerald-500/10 text-emerald-400";
      case "Proposal":
        return "border-purple-500/25 bg-purple-500/10 text-purple-300";
      case "Audit Call":
        return "border-amber-500/25 bg-amber-500/10 text-amber-400";
      default:
        return "border-[#262E3F] bg-[#0A0D13] text-zinc-300";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Prospecting</h1>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-400">
              <DollarSign className="h-3 w-3" />
              {totalPipeline.toLocaleString()} pipeline
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Outbound site audit targets and ConnectLn Leads SDR conversions (USD).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Target
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#1D2330] bg-[#11151F]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#1D2330] bg-[#0D1119] text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Company &amp; Contact</th>
                <th className="px-4 py-3">Website</th>
                <th className="px-4 py-3">Audit Findings</th>
                <th className="px-4 py-3 text-right">Est. Value</th>
                <th className="px-4 py-3">Follow-Up</th>
                <th className="px-4 py-3 text-right">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D2330] text-[13px]">
              {prospects.map((pros) => (
                <tr key={pros.id} className="hover:bg-[#141925]">
                  <td className="px-4 py-3.5">
                    <div className="font-medium text-zinc-100">{pros.company}</div>
                    <div className="text-[11px] text-zinc-500">{pros.contactName}</div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs">
                    <a
                      href={`https://${pros.website}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      <span>{pros.website}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="max-w-md px-4 py-3.5 text-xs text-zinc-400">{pros.auditNote}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-medium text-zinc-100 tabular-nums">
                    ${pros.dealValueUsd.toLocaleString()}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-zinc-400">
                    {pros.nextFollowUp}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">
                    <select
                      value={pros.stage}
                      onChange={(e) => handleStageChange(pros.id, e.target.value as ProspectStage)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none ${stagePillColor(
                        pros.stage
                      )}`}
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st} className="bg-[#11151F] text-zinc-100">
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#262E3F] bg-[#11151F] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1D2330] pb-3">
              <h3 className="text-sm font-semibold text-zinc-100">Add Prospecting Target</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddProspect} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Contact person"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
                <input
                  type="number"
                  value={dealValueUsd}
                  onChange={(e) => setDealValueUsd(e.target.value)}
                  placeholder="Deal value ($)"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="Website (e.g. acmecorp.com)"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <textarea
                rows={3}
                value={auditNote}
                onChange={(e) => setAuditNote(e.target.value)}
                placeholder="Technical audit notes (Speed, SEO, SSL)..."
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#262E3F] px-3.5 py-2 text-xs text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  Save Prospect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
