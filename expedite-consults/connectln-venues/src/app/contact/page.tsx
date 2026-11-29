"use client";

import React, { useState } from "react";
import { Mail, PhoneCall, MapPin, Send, CheckCircle2, Globe } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("New York");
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
          type: "contact",
          name,
          email,
          phone,
          city,
          message,
        }),
      });
      if (res.ok) setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#F5A623]">
          24/7 LUXURY CONCIERGE
        </span>
        <h1 className="mt-2 font-serif-luxury text-4xl font-bold text-white sm:text-5xl">
          Connect With a ConnectLn Specialist
        </h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-[#1E2A4A] bg-[#10172C] p-6">
            <h2 className="font-serif-luxury text-2xl font-bold text-white">
              Regional Salons
            </h2>
            <div className="mt-4 space-y-4 text-sm text-slate-300">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
                <div>
                  <p className="font-semibold text-white">New York Flagship</p>
                  <p className="text-xs text-slate-400">768 Fifth Avenue, Suite 1400, New York, NY 10019</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F5A623]" />
                <div>
                  <p className="font-semibold text-white">Los Angeles &amp; Beverly Hills Desk</p>
                  <p className="text-xs text-slate-400">9601 Wilshire Blvd, Beverly Hills, CA 90210</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <PhoneCall className="h-4 w-4 shrink-0 text-[#F5A623]" />
                <span>+1 (310) 555-0188</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-[#F5A623]" />
                <span>concierge@connectln.app</span>
              </div>
              <div className="flex items-center gap-3">
                <Globe className="h-4 w-4 shrink-0 text-[#F5A623]" />
                <span>venues.connectln.app</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#1E2A4A] bg-[#10172C] p-6 sm:p-8 lg:col-span-7">
          {submitted ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <h2 className="mt-3 font-serif-luxury text-2xl font-bold text-white">
                Concierge Request Confirmed
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                A dedicated ConnectLn Venues specialist will reach out within 2 hours with curated venue date holds.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Julian & Clara"
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (310) 555-0188"
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-300">
                    Preferred Destination
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  >
                    <option>New York</option>
                    <option>Los Angeles</option>
                    <option>Napa Valley</option>
                    <option>Asheville</option>
                    <option>Banff</option>
                    <option>Lake Como</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Celebration Dates &amp; Guest Details
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your target wedding dates, guest count, and preferred venues..."
                  className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3.5 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3 text-xs font-extrabold text-[#070B19]"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Send Message to Concierge"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
