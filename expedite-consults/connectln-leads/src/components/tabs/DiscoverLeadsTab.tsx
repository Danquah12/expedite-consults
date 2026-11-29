"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  ExternalLink,
  Flame,
  Globe,
  Instagram,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Radio,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import type {
  CrmList,
  DiscoveredLead,
  DiscoveryDataSource,
  LeadSource,
} from "@/lib/types";

interface DiscoverLeadsTabProps {
  leads: DiscoveredLead[];
  query: string;
  source: LeadSource;
  dataSource: DiscoveryDataSource;
  discovering: boolean;
  crmLists: CrmList[];
  onOpenWhatsApp: (lead: DiscoveredLead) => void;
  onSaveToCrmList: (
    listName: string,
    selectedLeads: DiscoveredLead[]
  ) => Promise<void>;
  onQuickSearch: (query: string, source: LeadSource) => void;
}

type FilterKey = "all" | "hot" | "missing" | "active";

export function DiscoverLeadsTab({
  leads,
  query,
  source,
  dataSource,
  discovering,
  crmLists,
  onOpenWhatsApp,
  onSaveToCrmList,
  onQuickSearch,
}: DiscoverLeadsTabProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [targetListName, setTargetListName] = useState(
    query || "plumbers in maryland"
  );
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  useEffect(() => {
    if (query) {
      setTargetListName(query);
    }
  }, [query]);

  const filteredLeads = useMemo(() => {
    if (filter === "hot") return leads.filter((l) => l.leadScore > 80);
    if (filter === "missing") return leads.filter((l) => !l.hasWebsite);
    if (filter === "active") return leads.filter((l) => l.hasWebsite);
    return leads;
  }, [leads, filter]);

  const totalFound = leads.length;
  const hotLeadsCount = leads.filter((l) => l.leadScore > 80).length;
  const missingWebsiteCount = leads.filter((l) => !l.hasWebsite).length;
  const liveOsmCount = leads.filter(
    (l) => l.isLive || l.dataSource === "OSM_LIVE"
  ).length;

  const allVisibleSelected =
    filteredLeads.length > 0 &&
    filteredLeads.every((l) => selectedIds.includes(l.id));

  function toggleAll() {
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredLeads.map((l) => l.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([
        ...selectedIds,
        ...filteredLeads.map((l) => l.id),
      ]);
      setSelectedIds(Array.from(merged));
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSaveSelected() {
    const selected = leads.filter((l) => selectedIds.includes(l.id));
    if (selected.length === 0) return;

    const listName = (targetListName || query || "My Saved Leads").trim();
    setSaving(true);
    await onSaveToCrmList(listName, selected);
    setSaving(false);
    setSelectedIds([]);
    setSaveToast(`Saved ${selected.length} lead(s) to "${listName}"`);
    setTimeout(() => setSaveToast(null), 3200);
  }

  return (
    <div className="space-y-5">
      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Leads Found
              </p>
              {dataSource === "OSM_LIVE" ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-400">
                  <Radio className="h-2.5 w-2.5" />
                  LIVE · OSM
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  Curated
                </span>
              )}
            </div>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
              {totalFound}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Source: <span className="font-medium text-slate-700">{source}</span> ·{" "}
              <span className="text-[#2563EB] font-medium">&ldquo;{query}&rdquo;</span>
              {liveOsmCount > 0 && (
                <span className="ml-1.5 font-semibold text-emerald-600">
                  ({liveOsmCount} live OSM)
                </span>
              )}
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#2563EB]">
            <Users className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Hot Leads (&gt;80 Score)
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#EA580C]">
              {hotLeadsCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              High conversion intent &amp; upgrade signals
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
            <Flame className="h-6 w-6" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Missing Websites
            </p>
            <p className="mt-1.5 text-3xl font-bold tracking-tight text-[#DC2626]">
              {missingWebsiteCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Prime candidates for turnkey web packages
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
            <AlertCircle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Filter & Quick Sample Presets Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: "all", label: `All Leads (${totalFound})` },
              { key: "hot", label: `Hot Leads (${hotLeadsCount})` },
              { key: "missing", label: `Missing Websites (${missingWebsiteCount})` },
              {
                key: "active",
                label: `Active Website (${totalFound - missingWebsiteCount})`,
              },
            ] as { key: FilterKey; label: string }[]
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filter === item.key
                  ? "bg-[#2563EB] text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Quick Searches:</span>
          {[
            "coffee shops in austin",
            "dental clinics in seattle",
            "plumbers in maryland",
            "solar installers in california",
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setTargetListName(preset);
                onQuickSearch(preset, source);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB] transition cursor-pointer"
            >
              <Search className="h-3 w-3" />
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Save Toast */}
      {saveToast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-xs font-semibold text-emerald-800 shadow-2xs">
          <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          {saveToast}
        </div>
      )}

      {/* Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-300 bg-[#EFF6FF] px-4 py-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-xs font-bold text-white">
              {selectedIds.length}
            </span>
            <span className="text-sm font-semibold text-slate-800">
              {selectedIds.length} lead{selectedIds.length > 1 ? "s" : ""} selected
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              list="existing-crm-lists"
              value={targetListName}
              onChange={(e) => setTargetListName(e.target.value)}
              placeholder="CRM list name..."
              className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none"
            />
            <datalist id="existing-crm-lists">
              {crmLists.map((l) => (
                <option key={l.id} value={l.name} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={handleSaveSelected}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 transition cursor-pointer"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookmarkPlus className="h-3.5 w-3.5" />
              )}
              Save Selected to CRM List
            </button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleAll}
                    aria-label="Select all visible leads"
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                  />
                </th>
                <th className="px-4 py-3.5">Business</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Digital Status</th>
                <th className="px-4 py-3.5">Lead Score</th>
                <th className="px-4 py-3.5">Recommended Service</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {discovering ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#2563EB]" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      Querying OpenStreetMap live B2B directory &amp; verifying lead signals...
                    </p>
                  </td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-14 text-center text-sm text-slate-500"
                  >
                    No leads match this filter. Try switching filters or running
                    a new discovery search above.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const isChecked = selectedIds.includes(lead.id);
                  const isHot = lead.leadScore > 80;
                  const isLiveOsm =
                    Boolean(lead.isLive) || lead.dataSource === "OSM_LIVE";

                  return (
                    <tr
                      key={lead.id}
                      className={`transition hover:bg-slate-50/80 ${
                        isChecked ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <td className="px-4 py-4 align-top">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRow(lead.id)}
                          aria-label={`Select ${lead.businessName}`}
                          className="mt-1 h-4 w-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                        />
                      </td>

                      {/* Business */}
                      <td className="px-4 py-4 align-top min-w-[270px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900 leading-snug">
                            {lead.businessName}
                          </span>
                          {isHot && (
                            <span
                              title="Hot Lead (>80 Score)"
                              className="inline-flex shrink-0 items-center text-[#EA580C]"
                            >
                              <Flame className="h-4 w-4 fill-[#EA580C]/20" />
                            </span>
                          )}
                          {isLiveOsm && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-400">
                              <Radio className="h-2.5 w-2.5" />
                              LIVE · OSM
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-600">
                            {lead.category}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 text-amber-600 font-semibold">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {lead.rating}
                            {lead.reviewCount > 0 ? ` (${lead.reviewCount})` : ""}
                          </span>
                        </div>
                        <div className="mt-1 flex items-start gap-1 text-xs text-slate-500">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{lead.address}</span>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-4 py-4 align-top min-w-[215px]">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          <span>{lead.phone}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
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

                      {/* Digital Status */}
                      <td className="px-4 py-4 align-top whitespace-nowrap">
                        {lead.hasWebsite ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB]">
                              <Globe className="h-3.5 w-3.5" />
                              Active
                            </span>
                            {lead.website && (
                              <a
                                href={lead.website}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block max-w-[175px] truncate text-[11px] text-slate-500 hover:text-[#2563EB] hover:underline"
                              >
                                {lead.website.replace(/^https?:\/\//, "")}
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#DC2626]">
                            <AlertCircle className="h-3.5 w-3.5" />
                            Missing Website
                          </span>
                        )}
                      </td>

                      {/* Lead Score */}
                      <td className="px-4 py-4 align-top min-w-[140px]">
                        <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                          <span
                            className={
                              isHot ? "text-[#EA580C]" : "text-[#2563EB]"
                            }
                          >
                            {lead.leadScore}/100
                          </span>
                          <span className="text-[10px] font-semibold uppercase text-slate-400">
                            {isHot ? "Hot" : "Warm"}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              isHot ? "bg-[#EA580C]" : "bg-[#2563EB]"
                            }`}
                            style={{ width: `${lead.leadScore}%` }}
                          />
                        </div>
                      </td>

                      {/* Recommended Service */}
                      <td className="px-4 py-4 align-top min-w-[235px]">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
                          <Sparkles className="h-3 w-3 shrink-0" />
                          {lead.recommendedService}
                        </span>
                        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                          {lead.serviceSublabel}
                        </p>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
