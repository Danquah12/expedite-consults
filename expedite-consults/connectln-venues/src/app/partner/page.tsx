"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, ShieldCheck, Send } from "lucide-react";

export default function PartnerPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("New York");
  const [propertyOrBrand, setPropertyOrBrand] = useState("");
  const [category, setCategory] = useState("Grand Ballroom / Historic Hotel");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "partner",
          name,
          email,
          phone,
          city,
          propertyOrBrand,
          category,
          message,
        }),
      });
      if (res.ok) setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#F5A623]/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F5A623]">
          <Building2 className="h-3.5 w-3.5" />
          PARTNER WITH CONNECTLN VENUES
        </span>
        <h1 className="mt-3 font-serif-luxury text-4xl font-bold text-white">
          Onboard Your Venue or Luxury Brand
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Connect your ballroom or estate inventory directly to the ConnectLn Redlock calendar and receive verified, high-intent deposit bookings with zero double-booking disputes.
        </p>

        {submitted ? (
          <div className="mt-8 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
            <h2 className="mt-3 font-serif-luxury text-2xl font-bold text-white">
              Partner Onboarding Application Received
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Our Supply &amp; Quality Audit team will contact you within 24 hours to schedule a property walkthrough and calendar sync.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Property or Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={propertyOrBrand}
                  onChange={(e) => setPropertyOrBrand(e.target.value)}
                  placeholder="e.g. The Ritz-Carlton Laguna Niguel"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Partner Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                >
                  <option>Grand Ballroom / Historic Hotel</option>
                  <option>Estate &amp; Botanical Gardens</option>
                  <option>Vineyard &amp; Conservatory</option>
                  <option>Lakefront Palace / European Villa</option>
                  <option>Wedding Photographer / Film Studio</option>
                  <option>Decor &amp; Floral Atelier</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Primary Contact Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Director of Events"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Business Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="events@property.com"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="New York"
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Phone Number
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (310) 555-0188"
                className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">
                Inventory, Max Guest Capacity &amp; Room Count
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your lawns/ballrooms, total guest capacity, and suite inventory..."
                className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
              />
            </div>

            <div className="flex flex-col items-center justify-between gap-4 border-t border-[#1E2A4A] pt-5 sm:flex-row">
              <span className="inline-flex items-center gap-2 text-xs text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                Zero listing fee — pay commission only on confirmed Redlock bookings
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-6 py-3 text-xs font-extrabold text-[#070B19]"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Submit Partner Application"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
