"use client";

import React, { useState } from "react";
import { Megaphone, Plus, Play, Pause, X } from "lucide-react";
import type { MarketingCampaign } from "@/lib/types";

interface MarketingViewProps {
  initialCampaigns: MarketingCampaign[];
}

export default function MarketingView({ initialCampaigns }: MarketingViewProps) {
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>(initialCampaigns);
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<MarketingCampaign["channel"]>("Cold Email");
  const [targetAudience, setTargetAudience] = useState("");
  const [monthlySpendUsd, setMonthlySpendUsd] = useState("180");

  const handleToggle = async (campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) =>
        c.id === campaignId ? { ...c, status: c.status === "Active" ? "Paused" : "Active" } : c
      )
    );
    const res = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggleCampaign", campaignId }),
    });
    if (res.ok) {
      const data = (await res.json()) as { campaigns: MarketingCampaign[] };
      setCampaigns(data.campaigns);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addCampaign",
        campaign: {
          name,
          channel,
          targetAudience,
          monthlySpendUsd: Number(monthlySpendUsd) || 0,
        },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { campaigns: MarketingCampaign[] };
      setCampaigns(data.campaigns);
      setName("");
      setTargetAudience("");
      setModalOpen(false);
    }
  };

  const totalLeads = campaigns.reduce((acc, c) => acc + c.leadsGenerated, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Marketing</h1>
            <span className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-purple-300">
              {totalLeads} attributed leads
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Growth experiments, automated audit sequences, and conversion performance.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
        >
          <Plus className="h-3.5 w-3.5" />
          New Campaign
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {campaigns.map((camp) => (
          <div
            key={camp.id}
            className="flex flex-col justify-between rounded-xl border border-[#1D2330] bg-[#11151F] p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                  <Megaphone className="h-3.5 w-3.5 text-orange-400" />
                  {camp.channel}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    camp.status === "Active"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                      : camp.status === "Paused"
                      ? "border-amber-500/25 bg-amber-500/10 text-amber-400"
                      : "border-[#262E3F] bg-[#0A0D13] text-zinc-400"
                  }`}
                >
                  {camp.status}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-zinc-100">{camp.name}</h3>
              <p className="mt-1 text-xs text-zinc-400">{camp.targetAudience}</p>
            </div>

            <div className="mt-5 space-y-3 border-t border-[#1D2330] pt-3.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-[#0A0D13] p-2">
                  <div className="font-mono text-sm font-semibold text-zinc-100">
                    {camp.leadsGenerated}
                  </div>
                  <div className="text-[10px] text-zinc-500">Leads</div>
                </div>
                <div className="rounded-lg bg-[#0A0D13] p-2">
                  <div className="font-mono text-sm font-semibold text-emerald-400">
                    {camp.conversionRate}%
                  </div>
                  <div className="text-[10px] text-zinc-500">Conv.</div>
                </div>
                <div className="rounded-lg bg-[#0A0D13] p-2">
                  <div className="font-mono text-sm font-semibold text-zinc-200">
                    ${camp.monthlySpendUsd}
                  </div>
                  <div className="text-[10px] text-zinc-500">Spend/mo</div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleToggle(camp.id)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#262E3F] bg-[#161B28] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#374151]"
              >
                {camp.status === "Active" ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-amber-400" />
                    Pause Campaign
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-emerald-400" />
                    Activate Campaign
                  </>
                )}
              </button>
            </div>
          </div>
        ))}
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
              <h3 className="text-sm font-semibold text-zinc-100">Launch Marketing Campaign</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-zinc-400 hover:bg-[#1D2330]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Campaign name"
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as MarketingCampaign["channel"])}
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                >
                  <option value="Cold Email">Cold Email</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="SEO Content">SEO Content</option>
                  <option value="Product Hunt">Product Hunt</option>
                  <option value="Referral">Referral</option>
                </select>
                <input
                  type="number"
                  value={monthlySpendUsd}
                  onChange={(e) => setMonthlySpendUsd(e.target.value)}
                  placeholder="Budget $/mo"
                  className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 text-xs text-zinc-100 focus:outline-none"
                />
              </div>
              <input
                type="text"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Target audience"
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
                  Launch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
