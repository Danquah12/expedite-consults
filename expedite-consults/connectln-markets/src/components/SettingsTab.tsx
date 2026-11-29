"use client";

import { useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Database,
  Globe2,
  Loader2,
  Save,
  Send,
  Sliders,
} from "lucide-react";
import type {
  AppSettings,
  BaseCurrencyCode,
  DataFeedProvider,
  MarketType,
} from "@/lib/types";
import {
  BASE_CURRENCIES,
  MARKET_CONFIGS,
  MARKET_LIST,
} from "@/lib/world-markets";

interface SettingsTabProps {
  settings: AppSettings;
  onSettingsSaved: (updated: AppSettings) => void;
}

const FEED_PROVIDERS: Array<{ id: DataFeedProvider; label: string }> = [
  {
    id: "yahoo",
    label: "Live Global Exchange Feed — Yahoo Finance (Free, No Key)",
  },
  { id: "twelvedata", label: "Twelve Data (Optional API Key Override)" },
  { id: "finnhub", label: "Finnhub (Optional API Key Override)" },
  { id: "alphavantage", label: "Alpha Vantage (Optional API Key Override)" },
  { id: "simulated", label: "Simulated Quant Engine (Offline Mode)" },
];

export function SettingsTab({ settings, onSettingsSaved }: SettingsTabProps) {
  const [form, setForm] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        settings?: AppSettings;
      };
      if (data.ok && data.settings) {
        setForm(data.settings);
        onSettingsSaved(data.settings);
        setSavedMsg(
          "World terminal preferences, data feed, and thresholds persisted."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Telegram Bot & Startup Desk Configuration */}
      <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Send className="h-4 w-4 text-[#38BDF8]" />
          <h2 className="text-sm font-semibold text-white">
            Telegram Signal Relay &amp; Desk Defaults
          </h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Telegram Bot Token
            </label>
            <input
              type="text"
              value={form.telegramBotToken}
              onChange={(e) =>
                setForm({ ...form, telegramBotToken: e.target.value })
              }
              placeholder="123456789:ABCdef..."
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs text-slate-100 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Channel / Chat ID
            </label>
            <input
              type="text"
              value={form.telegramChatId}
              onChange={(e) =>
                setForm({ ...form, telegramChatId: e.target.value })
              }
              placeholder="@connectln_signals_desk"
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs text-slate-100 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <Globe2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                Default Startup Market
              </label>
              <select
                value={form.defaultMarket}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultMarket: e.target.value as MarketType,
                  })
                }
                className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
              >
                {MARKET_LIST.map((m) => {
                  const cfg = MARKET_CONFIGS[m];
                  return (
                    <option key={m} value={m}>
                      {cfg.flag} {cfg.shortLabel} — {cfg.label}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Global Base Currency
              </label>
              <select
                value={form.baseCurrency}
                onChange={(e) =>
                  setForm({
                    ...form,
                    baseCurrency: e.target.value as BaseCurrencyCode,
                  })
                }
                className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
              >
                {BASE_CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur} — Consolidated Net Worth
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Risk & Indicator Thresholds */}
      <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5">
        <div className="mb-4 flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#A855F7]" />
          <h2 className="text-sm font-semibold text-white">
            Risk &amp; Indicator Thresholds
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              RSI Oversold Level
            </label>
            <input
              type="number"
              min={10}
              max={45}
              value={form.rsiOversold}
              onChange={(e) =>
                setForm({ ...form, rsiOversold: Number(e.target.value) })
              }
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              RSI Overbought Level
            </label>
            <input
              type="number"
              min={55}
              max={90}
              value={form.rsiOverbought}
              onChange={(e) =>
                setForm({ ...form, rsiOverbought: Number(e.target.value) })
              }
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Max Risk Per Trade (%)
            </label>
            <input
              type="number"
              step={0.25}
              min={0.25}
              max={10}
              value={form.riskPerTradePct}
              onChange={(e) =>
                setForm({ ...form, riskPerTradePct: Number(e.target.value) })
              }
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Min AI Confidence (%)
            </label>
            <input
              type="number"
              min={50}
              max={95}
              value={form.confidenceThreshold}
              onChange={(e) =>
                setForm({
                  ...form,
                  confidenceThreshold: Number(e.target.value),
                })
              }
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer items-center justify-between rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold text-white">
              Auto-Sync Market Feed
            </div>
            <div className="text-[11px] text-slate-400">
              Automatically refresh live tick indicator stream
            </div>
          </div>
          <input
            type="checkbox"
            checked={form.autoSyncEnabled}
            onChange={(e) =>
              setForm({ ...form, autoSyncEnabled: e.target.checked })
            }
            className="h-4 w-4 accent-[#29A8DF]"
          />
        </label>
      </div>

      {/* Market Data Feed Provider & API Key */}
      <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5 lg:col-span-2">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#10B981]" />
            <h2 className="text-sm font-semibold text-white">
              Market Data Feed Provider &amp; API Key
            </h2>
          </div>
          <span className="rounded-full border border-[#1E2E52] bg-[#090E1A] px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
            Automatic Quant Fallback Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Data Feed Provider
            </label>
            <select
              value={form.dataFeedProvider}
              onChange={(e) =>
                setForm({
                  ...form,
                  dataFeedProvider: e.target.value as DataFeedProvider,
                })
              }
              className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            >
              {FEED_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Provider API Key (Optional)
            </label>
            <input
              type="password"
              value={form.marketApiKey}
              onChange={(e) =>
                setForm({ ...form, marketApiKey: e.target.value })
              }
              placeholder={
                form.dataFeedProvider === "simulated" ||
                form.dataFeedProvider === "yahoo"
                  ? "No API key needed for free live Yahoo Finance or offline mode"
                  : "Enter optional API key override..."
              }
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
            />
          </div>
        </div>
        <p className="mt-2.5 text-[11px] text-slate-400">
          When a live provider and API key are configured,{" "}
          <span className="font-semibold text-slate-200">Sync Live Data</span>{" "}
          queries real-time quotes with a 4s timeout and seamlessly falls back
          to the built-in quantitative tick engine if rate-limited or offline.
        </p>
      </div>

      {/* Save Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2E52] bg-[#111B33] p-4 lg:col-span-2">
        <div className="text-xs text-slate-400">
          {savedMsg ? (
            <span className="flex items-center gap-2 font-medium text-[#10B981]">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </span>
          ) : (
            "Changes apply immediately to World Desks, AI Scanner, Portfolio, and Sync Engine."
          )}
        </div>
        <button
          type="submit"
          disabled={saving}
          className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#29A8DF] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#38BDF8] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Configuration
        </button>
      </div>
    </form>
  );
}
