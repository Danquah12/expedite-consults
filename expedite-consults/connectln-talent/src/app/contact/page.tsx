"use client";

import React, { useState } from "react";
import { MapPin, Mail, Phone, Clock, CheckCircle2, Send } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [practice, setPractice] = useState("Tech & Lateral Staffing");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen pb-20">
      <section className="bg-[#0A1324] text-white border-b border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#38BDF8]">
            CONTACT ADVISORY
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight">
            Connect with ConnectLn Talent Advisory
          </h1>
          <p className="mt-2.5 text-base text-slate-300 max-w-2xl">
            Discuss confidential executive search mandates, USD + RSU offer structuring, or US &amp;
            global HR compliance reviews directly with our managing partners.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Contact Details + Bespoke SVG Map */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
              <h2 className="text-lg font-bold text-[#0F172A]">Advisory Offices</h2>

              <div className="space-y-4 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#0284C7] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#0F172A]">San Francisco &amp; New York Hubs</p>
                    <p>548 Market Street, Suite 4200, San Francisco, CA 94104 · 350 Fifth Ave, New York, NY 10118</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-[#0284C7] shrink-0" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Advisory Email</p>
                    <p>advisory@connectln.app</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-[#0284C7] shrink-0" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Direct Partner Desk</p>
                    <p>+1 (415) 890-4200</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-[#0284C7] shrink-0" />
                  <div>
                    <p className="font-bold text-[#0F172A]">Operating Hours</p>
                    <p>Mon – Fri · 8:30 AM – 6:30 PM PT / ET</p>
                  </div>
                </div>
              </div>

              {/* Clean Offline SVG Corridor Graphic */}
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-[#0A1324] p-4">
                <svg
                  viewBox="0 0 360 150"
                  className="w-full h-auto"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-label="San Francisco and New York Office Corridor Illustration"
                >
                  <path
                    d="M0 30H360 M0 75H360 M0 120H360 M70 0V150 M180 0V150 M290 0V150"
                    stroke="#FFFFFF"
                    strokeOpacity="0.08"
                    strokeWidth="1"
                  />
                  <path d="M20 75H340" stroke="#2B95D6" strokeOpacity="0.45" strokeWidth="4" />
                  <path d="M180 15V135" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="3" />
                  <circle cx="110" cy="75" r="14" fill="#2B95D6" fillOpacity="0.25" />
                  <circle cx="110" cy="75" r="6" fill="#2B95D6" stroke="#FFFFFF" strokeWidth="2" />
                  <circle cx="250" cy="75" r="14" fill="#14B8A6" fillOpacity="0.25" />
                  <circle cx="250" cy="75" r="6" fill="#14B8A6" stroke="#FFFFFF" strokeWidth="2" />
                  <rect x="34" y="30" width="142" height="32" rx="6" fill="#132542" stroke="#2B95D6" strokeOpacity="0.5" />
                  <text x="44" y="45" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                    San Francisco HQ
                  </text>
                  <text x="44" y="56" fill="#94A3B8" fontSize="8">
                    548 Market St, CA 94104
                  </text>
                  <rect x="194" y="92" width="142" height="32" rx="6" fill="#132542" stroke="#14B8A6" strokeOpacity="0.5" />
                  <text x="204" y="107" fill="#FFFFFF" fontSize="9.5" fontWeight="700">
                    New York Advisory Desk
                  </text>
                  <text x="204" y="118" fill="#94A3B8" fontSize="8">
                    350 Fifth Ave, NY 10118
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-[#0F172A]">Inquiry Received</h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Thank you, <span className="font-semibold text-[#0F172A]">{name}</span>. A
                    managing partner from our <span className="font-semibold">{practice}</span> desk
                    will respond to <span className="font-semibold">{email}</span> within 4 business
                    hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName("");
                      setEmail("");
                      setCompany("");
                      setMessage("");
                    }}
                    className="rounded-xl bg-[#0F172A] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1E293B] cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-[#0F172A]">Send an Advisory Brief</h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Share your hiring targets, equity ranges, or compliance audit timeline.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jordan Taylor"
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="jordan@enterprise.com"
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Enterprise Corp."
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Practice Area
                      </label>
                      <select
                        value={practice}
                        onChange={(e) => setPractice(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none"
                      >
                        <option value="Tech & Lateral Staffing">Tech &amp; Lateral Staffing</option>
                        <option value="Retained Executive Search">Retained Executive Search</option>
                        <option value="Employment Law & Compliance Advisory">
                          Employment Law &amp; Compliance Advisory
                        </option>
                        <option value="Global Payroll & Equity Operations">
                          Global Payroll &amp; Equity Operations
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Mandate or Compliance Brief *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your open leadership roles, USD compensation bands, headcount, or upcoming multi-state/global audit needs..."
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#2B95D6] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#2B95D6] px-6 py-3 text-sm font-bold text-white hover:bg-[#0284C7] transition-colors cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    Submit Advisory Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
