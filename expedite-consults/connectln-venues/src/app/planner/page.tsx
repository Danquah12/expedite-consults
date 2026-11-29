"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  CheckSquare,
  Square,
  Plus,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { formatUSD } from "@/lib/format";

interface ChecklistItem {
  id: string;
  phase: string;
  task: string;
  done: boolean;
}

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: "c1", phase: "12 Months Out", task: "Lock flagship venue & prime weekend date via ConnectLn Redlock", done: true },
  { id: "c2", phase: "10 Months Out", task: "Finalize guest room block & private airport chauffeur schedule", done: true },
  { id: "c3", phase: "8 Months Out", task: "Book 35mm editorial cinematographer & floral design atelier", done: false },
  { id: "c4", phase: "6 Months Out", task: "Curate cocktail hour & 5-course tasting menu with executive chef", done: false },
  { id: "c5", phase: "4 Months Out", task: "Send boxed invitations & launch digital RSVP suite", done: false },
  { id: "c6", phase: "2 Months Out", task: "Finalize couture fittings, hair/makeup trials & seating chart", done: false },
  { id: "c7", phase: "15 Days Out", task: "Settle remaining 75% venue balance & lock guest rooming list", done: false },
];

const BUDGET_ALLOCATIONS = [
  { key: "venue", label: "Venue, Function Package & Rooms", pct: 46, color: "bg-[#F5A623]" },
  { key: "decor", label: "Ceremony Arch, Florals & Lighting Design", pct: 18, color: "bg-emerald-400" },
  { key: "catering", label: "Specialty Cocktails & Late-Night Bites", pct: 15, color: "bg-sky-400" },
  { key: "photo", label: "Photography & 4K Cinema", pct: 9, color: "bg-purple-400" },
  { key: "attire", label: "Bridal/Groom Couture & Styling", pct: 7, color: "bg-rose-400" },
  { key: "music", label: "String Quartet, Live Band & DJ", pct: 5, color: "bg-amber-300" },
];

export default function PlannerPage() {
  const [totalBudget, setTotalBudget] = useState<number>(120000);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST);
  const [newTask, setNewTask] = useState("");
  const [newPhase, setNewPhase] = useState("6 Months Out");

  const completedCount = useMemo(
    () => checklist.filter((c) => c.done).length,
    [checklist]
  );

  const progressPct = Math.round((completedCount / Math.max(1, checklist.length)) * 100);

  function toggleTask(id: string) {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  }

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.trim()) return;
    setChecklist((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        phase: newPhase,
        task: newTask.trim(),
        done: false,
      },
    ]);
    setNewTask("");
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
            <Sparkles className="h-3.5 w-3.5" />
            INTERACTIVE STUDIO
          </span>
          <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
            Wedding Budget Splitter &amp; Checklist
          </h1>
        </div>
        <Link
          href="/venues/v1"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-2.5 text-xs font-bold text-[#070B19]"
        >
          Lock Venue Date Now
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Budget Splitter */}
        <section className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:p-8 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 text-[#F5A623]" />
            <h2 className="font-serif-luxury text-2xl font-bold text-white">
              Smart Luxury Budget Splitter
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Slide or select your total celebration budget in USD to preview ideal category allocations.
          </p>

          <div className="mt-6 rounded-2xl border border-[#1E2A4A] bg-[#0B1022] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Celebration Budget
              </span>
              <span className="text-2xl font-extrabold text-[#F5B014]">
                {formatUSD(totalBudget)}
              </span>
            </div>
            <input
              type="range"
              min={50000}
              max={500000}
              step={10000}
              value={totalBudget}
              onChange={(e) => setTotalBudget(Number(e.target.value))}
              className="mt-4 w-full accent-[#F5A623]"
              aria-label="Total wedding budget slider"
            />
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
              <span>$50K</span>
              <span>$250K</span>
              <span>$500K</span>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {BUDGET_ALLOCATIONS.map((item) => {
              const amount = Math.round((totalBudget * item.pct) / 100);
              return (
                <div key={item.key}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200">
                      {item.label}{" "}
                      <span className="text-slate-400">({item.pct}%)</span>
                    </span>
                    <span className="font-bold text-white">{formatUSD(amount)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#070B19]">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Wedding Checklist */}
        <section className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:p-8 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif-luxury text-2xl font-bold text-white">
                12-Month Milestone Checklist
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {completedCount} of {checklist.length} milestones completed ({progressPct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChecklist(DEFAULT_CHECKLIST)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E2A4A] px-2.5 py-1.5 text-[11px] text-slate-300 hover:border-[#F5A623]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#070B19]">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <form onSubmit={addTask} className="mt-5 flex flex-col gap-2 sm:flex-row">
            <select
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value)}
              className="rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2 text-xs text-white focus:border-[#F5A623] focus:outline-none"
            >
              <option>12 Months Out</option>
              <option>6 Months Out</option>
              <option>3 Months Out</option>
              <option>15 Days Out</option>
            </select>
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add custom wedding milestone..."
              className="flex-1 rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#F5A623] px-4 py-2 text-xs font-bold text-[#070B19]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          <div className="mt-5 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
            {checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleTask(item.id)}
                className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                  item.done
                    ? "border-emerald-500/30 bg-emerald-500/10"
                    : "border-[#1E2A4A] bg-[#0B1022] hover:border-[#F5A623]/50"
                }`}
              >
                {item.done ? (
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                ) : (
                  <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div className="flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#F5A623]">
                    {item.phase}
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      item.done ? "text-slate-400 line-through" : "text-white"
                    }`}
                  >
                    {item.task}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
