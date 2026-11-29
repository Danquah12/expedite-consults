"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  FolderPlus,
  Globe,
  Instagram,
  ListChecks,
  MapPin,
  MessageCircle,
  Phone,
  Radio,
  Sparkles,
  Trash2,
} from "lucide-react";
import type {
  CrmLead,
  CrmList,
  PipelineStatus,
  TeamMember,
} from "@/lib/types";

interface CrmListsTabProps {
  lists: CrmList[];
  team: TeamMember[];
  onUpdateLead: (
    listId: string,
    leadId: string,
    updates: Partial<
      Pick<CrmLead, "status" | "followUpDate" | "assignedTo" | "callNotes">
    >
  ) => Promise<void>;
  onDeleteLead: (listId: string, leadId: string) => Promise<void>;
  onCreateList: (listName: string) => Promise<void>;
  onAnalyzeLead: (listId: string, lead: CrmLead) => void;
  onOpenCustomAudit: () => void;
  onOpenWhatsApp: (lead: CrmLead) => void;
  onQuickAddTask: (lead: CrmLead, listName: string) => void;
}

const STATUS_STYLES: Record<PipelineStatus, string> = {
  New: "border-emerald-200 bg-[#ECFDF5] text-[#10B981]",
  Contacted: "border-blue-200 bg-blue-50 text-[#2563EB]",
  "Proposal Sent": "border-amber-200 bg-amber-50 text-amber-700",
  Won: "border-teal-200 bg-teal-50 text-teal-700",
};

function escapeCsv(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

export function CrmListsTab({
  lists,
  team,
  onUpdateLead,
  onDeleteLead,
  onCreateList,
  onAnalyzeLead,
  onOpenCustomAudit,
  onOpenWhatsApp,
  onQuickAddTask,
}: CrmListsTabProps) {
  const [activeListId, setActiveListId] = useState<string>(lists[0]?.id || "");
  const [newListName, setNewListName] = useState("");
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  useEffect(() => {
    if (!lists.some((l) => l.id === activeListId)) {
      setActiveListId(lists[0]?.id || "");
    }
  }, [lists, activeListId]);

  const activeList = lists.find((l) => l.id === activeListId) || lists[0];

  function handleExportCsv() {
    if (!activeList) return;
    const headers = [
      "Business Name",
      "Category",
      "Address",
      "Phone",
      "Website",
      "Lead Score",
      "Status",
      "Follow-Up Date",
      "Assigned To",
      "Call Notes",
      "Recommended Service",
    ];
    const rows = activeList.leads.map((lead) => [
      lead.businessName,
      lead.category,
      lead.address,
      lead.phone,
      lead.website || "Missing Website",
      String(lead.leadScore),
      lead.status,
      lead.followUpDate,
      lead.assignedTo,
      lead.callNotes,
      lead.recommendedService,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsv(cell)).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `${activeList.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-leads.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleSaveField(
    listId: string,
    leadId: string,
    updates: Partial<
      Pick<CrmLead, "status" | "followUpDate" | "assignedTo" | "callNotes">
    >
  ) {
    await onUpdateLead(listId, leadId, updates);
    setSavedNoticeId(leadId);
    setTimeout(() => {
      setSavedNoticeId((curr) => (curr === leadId ? null : curr));
    }, 1500);
  }

  async function handleAddList(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    await onCreateList(trimmed);
    setNewListName("");
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left Sidebar: My Lead Lists */}
      <aside className="lg:col-span-3 space-y-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <ListChecks className="h-4 w-4 text-[#2563EB]" />
              My Lead Lists
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {lists.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {lists.map((list) => {
              const isSelected = activeList?.id === list.id;
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => setActiveListId(list.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition cursor-pointer ${
                    isSelected
                      ? "bg-[#EFF6FF] text-[#2563EB] border border-blue-200 shadow-2xs"
                      : "text-slate-700 hover:bg-slate-50 border border-transparent"
                  }`}
                >
                  <span className="truncate text-xs font-semibold">
                    {list.name}
                  </span>
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isSelected
                        ? "bg-[#2563EB] text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {list.leads.length} leads
                  </span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleAddList}
            className="mt-4 pt-3 border-t border-slate-100 space-y-2"
          >
            <label className="block text-[11px] font-semibold text-slate-500">
              Create New Lead List
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="e.g. dental clinics in austin"
                className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#2563EB] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Create list"
                className="inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-white hover:bg-blue-700 cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      </aside>

      {/* Main Panel */}
      <section className="lg:col-span-9 space-y-4">
        {!activeList ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Create or select a CRM list to manage your saved leads.
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            {/* List Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 bg-slate-50/70">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-bold text-slate-900">
                    {activeList.name}
                  </h2>
                  <span className="rounded-full bg-[#EFF6FF] border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB]">
                    {activeList.leads.length} saved leads
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  {(
                    ["New", "Contacted", "Proposal Sent", "Won"] as PipelineStatus[]
                  ).map((st) => {
                    const count = activeList.leads.filter(
                      (l) => l.status === st
                    ).length;
                    return (
                      <span
                        key={st}
                        className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_STYLES[st]}`}
                      >
                        {st}: {count}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenCustomAudit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-emerald-400 shadow-2xs hover:bg-slate-800 transition cursor-pointer"
                >
                  <Cpu className="h-3.5 w-3.5" />
                  Audit Custom Domain
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={activeList.leads.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50 transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#2563EB]" />
                  Export to CSV
                </button>
              </div>
            </div>

            {/* Saved Leads Pipeline Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Business</th>
                    <th className="px-4 py-3.5">Contact Info</th>
                    <th className="px-5 py-3.5">Pipeline &amp; Follow-up</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeList.leads.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-14 text-center text-sm text-slate-500"
                      >
                        No leads in this list yet. Go to{" "}
                        <span className="font-semibold text-[#2563EB]">
                          Discover Leads
                        </span>
                        , select businesses, and click{" "}
                        <span className="font-semibold">
                          Save Selected to CRM List
                        </span>
                        .
                      </td>
                    </tr>
                  ) : (
                    activeList.leads.map((lead) => {
                      const noteValue =
                        notesDraft[lead.id] !== undefined
                          ? notesDraft[lead.id]
                          : lead.callNotes;
                      const isLiveOsm =
                        Boolean(lead.isLive) || lead.dataSource === "OSM_LIVE";

                      return (
                        <tr
                          key={lead.id}
                          className="align-top transition hover:bg-slate-50/50"
                        >
                          {/* Business + Tech Stack Analysis */}
                          <td className="px-5 py-4 min-w-[275px]">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p className="font-semibold text-slate-900">
                                    {lead.businessName}
                                  </p>
                                  {isLiveOsm && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-400">
                                      <Radio className="h-2.5 w-2.5" />
                                      LIVE · OSM
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {lead.category}
                                </p>
                              </div>
                              <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                Score {lead.leadScore}
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-start gap-1 text-xs text-slate-500">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span>{lead.address}</span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                              {lead.hasWebsite ? (
                                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                                  <Globe className="h-3 w-3" />
                                  Active Site
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                                  <AlertCircle className="h-3 w-3" />
                                  Missing Website
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                                <Sparkles className="h-3 w-3 text-[#2563EB]" />
                                {lead.recommendedService}
                              </span>
                            </div>

                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onAnalyzeLead(activeList.id, lead)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 transition cursor-pointer"
                              >
                                <Cpu className="h-3.5 w-3.5" />
                                {lead.techAudit
                                  ? "View Live Tech Audit"
                                  : "Run Live Domain Audit"}
                              </button>
                              {lead.techAudit && (
                                <span className="text-[11px] font-medium text-[#10B981]">
                                  ·{" "}
                                  {lead.techAudit.auditSource === "LIVE_AUDIT"
                                    ? "Live Audited"
                                    : "Audited"}{" "}
                                  ({lead.techAudit.estimatedDealValue})
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Contact Info */}
                          <td className="px-4 py-4 min-w-[205px]">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                              <Phone className="h-3.5 w-3.5 text-slate-400" />
                              <span>{lead.phone}</span>
                            </div>
                            {lead.website && (
                              <p className="mt-1 max-w-[190px] truncate text-xs text-[#2563EB]">
                                {lead.website.replace(/^https?:\/\//, "")}
                              </p>
                            )}
                            <div className="mt-2.5 flex flex-col items-start gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenWhatsApp(lead)}
                                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#10B981] hover:bg-emerald-100 transition cursor-pointer"
                              >
                                <MessageCircle className="h-3 w-3" />
                                Outreach / WhatsApp
                              </button>
                              <a
                                href={`https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(
                                  lead.businessName
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Find on LinkedIn
                              </a>
                              <a
                                href={`https://www.instagram.com/explore/tags/${encodeURIComponent(
                                  lead.instagramHandle
                                )}/`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DB2777] hover:underline"
                              >
                                <Instagram className="h-3 w-3" />
                                Find on Instagram
                              </a>
                            </div>
                          </td>

                          {/* Pipeline & Follow-up */}
                          <td className="px-5 py-4 min-w-[320px]">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  Stage
                                </label>
                                <select
                                  value={lead.status}
                                  onChange={(e) =>
                                    handleSaveField(activeList.id, lead.id, {
                                      status: e.target.value as PipelineStatus,
                                    })
                                  }
                                  className={`w-full rounded-lg border px-2 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer ${STATUS_STYLES[lead.status]}`}
                                >
                                  <option value="New">New</option>
                                  <option value="Contacted">Contacted</option>
                                  <option value="Proposal Sent">
                                    Proposal Sent
                                  </option>
                                  <option value="Won">Won</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  Follow-up
                                </label>
                                <input
                                  type="date"
                                  value={lead.followUpDate}
                                  onChange={(e) =>
                                    handleSaveField(activeList.id, lead.id, {
                                      followUpDate: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-[#2563EB] focus:outline-none"
                                />
                              </div>

                              <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                                  Assignee
                                </label>
                                <select
                                  value={lead.assignedTo}
                                  onChange={(e) =>
                                    handleSaveField(activeList.id, lead.id, {
                                      assignedTo: e.target.value,
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-[#2563EB] focus:outline-none cursor-pointer"
                                >
                                  <option value="Unassigned">Assign To...</option>
                                  {team.map((member) => (
                                    <option key={member.id} value={member.name}>
                                      {member.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="mt-2">
                              <textarea
                                rows={2}
                                value={noteValue}
                                onChange={(e) =>
                                  setNotesDraft((prev) => ({
                                    ...prev,
                                    [lead.id]: e.target.value,
                                  }))
                                }
                                onBlur={() => {
                                  if (noteValue !== lead.callNotes) {
                                    handleSaveField(activeList.id, lead.id, {
                                      callNotes: noteValue,
                                    });
                                  }
                                }}
                                placeholder="Call notes..."
                                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
                              />
                            </div>

                            <div className="mt-1.5 flex items-center justify-between text-[11px]">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onQuickAddTask(lead, activeList.name)
                                  }
                                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline cursor-pointer"
                                >
                                  <CalendarPlus className="h-3.5 w-3.5" />
                                  Add Follow-up Task
                                </button>
                                {savedNoticeId === lead.id && (
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#10B981]">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Saved
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteLead(activeList.id, lead.id)
                                }
                                title="Remove from list"
                                className="inline-flex items-center gap-1 text-slate-400 hover:text-[#DC2626] transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
