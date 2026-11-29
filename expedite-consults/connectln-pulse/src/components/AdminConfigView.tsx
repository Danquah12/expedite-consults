"use client";

import React, { useState } from "react";
import { Save, CheckCircle2, BellRing, Webhook, Shield } from "lucide-react";
import type { AdminSettings } from "@/lib/types";

interface AdminConfigViewProps {
  initialAdmin: AdminSettings;
}

export default function AdminConfigView({ initialAdmin }: AdminConfigViewProps) {
  const [admin, setAdmin] = useState<AdminSettings>(initialAdmin);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/state", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateAdmin", admin }),
      });
      if (res.ok) {
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">Admin</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Configure uptime SLA thresholds, SSL warning windows, and Slack/email webhook routing.
          </p>
        </div>

        {savedBanner && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Configuration persisted
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-2">
        {/* Alert Thresholds */}
        <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#1D2330] pb-3">
            <BellRing className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-zinc-100">Probe &amp; Alert Thresholds</h2>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Latency Alert (ms)</label>
              <input
                type="number"
                value={admin.latencyAlertMs}
                onChange={(e) =>
                  setAdmin((prev) => ({ ...prev, latencyAlertMs: Number(e.target.value) || 800 }))
                }
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Uptime Alert (%)</label>
              <input
                type="number"
                step="0.1"
                value={admin.uptimeAlertThreshold}
                onChange={(e) =>
                  setAdmin((prev) => ({
                    ...prev,
                    uptimeAlertThreshold: Number(e.target.value) || 99,
                  }))
                }
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">SSL Warning Window (days)</label>
              <input
                type="number"
                value={admin.sslWarningDays}
                onChange={(e) =>
                  setAdmin((prev) => ({ ...prev, sslWarningDays: Number(e.target.value) || 30 }))
                }
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Ping Interval (seconds)</label>
              <input
                type="number"
                value={admin.pingIntervalSeconds}
                onChange={(e) =>
                  setAdmin((prev) => ({
                    ...prev,
                    pingIntervalSeconds: Number(e.target.value) || 60,
                  }))
                }
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 text-xs text-zinc-300 cursor-pointer">
            <input
              type="checkbox"
              checked={admin.autoAuditBrokenLinks}
              onChange={(e) =>
                setAdmin((prev) => ({ ...prev, autoAuditBrokenLinks: e.target.checked }))
              }
              className="h-4 w-4 rounded border-[#262E3F] bg-[#0A0D13] accent-emerald-500"
            />
            Run nightly broken-link &amp; Lighthouse crawl across all active monitors
          </label>
        </div>

        {/* Webhook & Pager Routing */}
        <div className="flex flex-col justify-between rounded-xl border border-[#1D2330] bg-[#11151F] p-5 space-y-4">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-[#1D2330] pb-3">
              <Webhook className="h-4 w-4 text-purple-400" />
              <h2 className="text-sm font-semibold text-zinc-100">Incident Webhooks &amp; Pager</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">Slack Webhook URL</label>
              <input
                type="url"
                value={admin.slackWebhookUrl}
                onChange={(e) =>
                  setAdmin((prev) => ({ ...prev, slackWebhookUrl: e.target.value }))
                }
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs text-zinc-400">On-Call Pager Email</label>
              <input
                type="email"
                value={admin.pagerEmail}
                onChange={(e) => setAdmin((prev) => ({ ...prev, pagerEmail: e.target.value }))}
                className="w-full rounded-lg border border-[#262E3F] bg-[#0A0D13] px-3 py-2 font-mono text-xs text-zinc-100 focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-[#1D2330] bg-[#0A0D13] p-3 text-xs text-zinc-400 flex items-center gap-2">
              <Shield className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                Webhooks trigger automatically when 24h uptime drops below{" "}
                <span className="font-mono text-zinc-200">{admin.uptimeAlertThreshold}%</span> or
                latency exceeds{" "}
                <span className="font-mono text-zinc-200">{admin.latencyAlertMs} ms</span>.
              </span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
