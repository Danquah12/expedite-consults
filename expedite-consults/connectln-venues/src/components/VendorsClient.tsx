"use client";

import React, { useMemo, useState } from "react";
import { Star, MapPin, Award, X, CheckCircle2, Send } from "lucide-react";
import type { Vendor } from "@/lib/types";
import { formatUSD, formatRating } from "@/lib/format";

const CATEGORIES = [
  "All",
  "Photography",
  "Decor & Floral",
  "Catering",
  "Bridal & Makeup",
  "Entertainment",
] as const;

export function VendorsClient({ vendors }: { vendors: Vendor[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [activeVendor, setActiveVendor] = useState<Vendor | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => {
    if (selectedCategory === "All") return vendors;
    return vendors.filter((v) => v.category === selectedCategory);
  }, [vendors, selectedCategory]);

  async function handleQuoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeVendor) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "vendor",
          name,
          email,
          phone,
          city: activeVendor.city,
          propertyOrBrand: activeVendor.name,
          category: activeVendor.category,
          message,
        }),
      });
      if (res.ok) {
        setSent(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              selectedCategory === cat
                ? "bg-[#F5A623] text-[#070B19] shadow"
                : "border border-[#1E2A4A] bg-[#10172C] text-slate-300 hover:border-[#F5A623]/60"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((vendor) => (
          <div
            key={vendor.id}
            className="flex flex-col justify-between rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 transition hover:border-[#F5A623]/55"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-[#131C36] px-3 py-1 text-[11px] font-bold text-[#F5A623]">
                  {vendor.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F5A623]">
                  <Star className="h-3.5 w-3.5 fill-[#F5A623]" />
                  {formatRating(vendor.rating)} ({vendor.reviewCount})
                </span>
              </div>

              <h2 className="mt-4 font-serif-luxury text-2xl font-bold text-white">
                {vendor.name}
              </h2>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#F5A623]" />
                  {vendor.city}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Award className="h-3.5 w-3.5 text-emerald-400" />
                  {vendor.portfolioTag}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {vendor.specialty}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-[#1E2A4A] pt-4">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                  Starting Investment
                </span>
                <span className="text-base font-bold text-white">
                  {formatUSD(vendor.startingPrice)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveVendor(vendor);
                  setSent(false);
                  setMessage(`Hi ${vendor.name}, we would love availability and bespoke pricing for our November 2026 celebration.`);
                }}
                className="rounded-xl bg-[#F5A623] px-4 py-2 text-xs font-bold text-[#070B19] transition hover:brightness-110"
              >
                Request Quote
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Vendor Quote Modal */}
      {activeVendor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveVendor(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-[#1E2A4A] hover:text-white"
              aria-label="Close quote modal"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="text-[11px] font-bold uppercase tracking-wider text-[#F5A623]">
              {activeVendor.category} · {activeVendor.city}
            </span>
            <h3 className="mt-1 font-serif-luxury text-2xl font-bold text-white">
              {activeVendor.name}
            </h3>

            {sent ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
                <p className="mt-2 font-bold text-white">Quote Request Sent!</p>
                <p className="mt-1 text-xs text-slate-300">
                  {activeVendor.name} will share their curated portfolio and date availability within 4 hours.
                </p>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="mt-5 space-y-3.5">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Full Name"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone Number (+1)"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                />
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3 text-xs font-bold text-[#070B19]"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? "Sending Request..." : "Send Concierge Inquiry"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
