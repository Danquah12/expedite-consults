"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, BadgeCheck, Clock, Headphones } from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/types";
import { ConnectLnLogo } from "./ServiceIcons";
import { PolicyKey, useServices } from "./ServicesProvider";

const TRUST_ITEMS = [
  {
    icon: BadgeCheck,
    title: "100% Verified",
    subtitle: "Background-checked ConnectLn pros",
  },
  {
    icon: ShieldCheck,
    title: "ConnectLn Guarantee",
    subtitle: "Up to $10,000 damage cover",
  },
  {
    icon: Clock,
    title: "On-Time Arrival",
    subtitle: "Or $25 credit added",
  },
  {
    icon: Headphones,
    title: "Dedicated Support",
    subtitle: "7 AM – 11 PM EST every day",
  },
];

const POLICY_LINKS: { label: string; key: PolicyKey }[] = [
  { label: "About Us", key: "about" },
  { label: "Privacy Policy", key: "privacy" },
  { label: "Terms of Service", key: "terms" },
  { label: "Refund & Cancellation", key: "refund" },
  { label: "Help Center & FAQ", key: "faq" },
];

export function TrustAndFooter() {
  const { openPolicyModal } = useServices();

  return (
    <div className="bg-[#0D1838] text-white mt-auto">
      {/* Navy Trust Strip */}
      <section className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-white/8 border border-white/12 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{item.subtitle}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Navy Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-block">
              <ConnectLnLogo dark size="md" />
            </Link>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              ConnectLn Services connects you with verified local service professionals. A simpler way to get work done.
            </p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              ConnectLn Services Inc. Operating in New York, Austin, San Francisco, and London.
            </p>
            <p className="text-xs text-slate-400">
              support@connectln.app · +1 (212) 555-0160 · services.connectln.app
            </p>
          </div>

          {/* TOP CATEGORIES */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 mb-4">
              TOP CATEGORIES
            </h3>
            <ul className="space-y-2.5 text-sm">
              {SERVICE_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link
                    href={`/services?category=${encodeURIComponent(category)}`}
                    className="text-slate-300 hover:text-white transition"
                  >
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* PARTNERS & PORTAL */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 mb-4">
              PARTNERS &amp; PORTAL
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/partner" className="text-slate-300 hover:text-white transition">
                  Become a Partner
                </Link>
              </li>
              <li>
                <Link href="/partner?tab=dashboard" className="text-slate-300 hover:text-white transition">
                  Partner Dashboard
                </Link>
              </li>
              <li>
                <Link href="/customer" className="text-slate-300 hover:text-white transition">
                  Customer Hub
                </Link>
              </li>
              <li>
                <Link href="/enterprise" className="text-slate-300 hover:text-white transition">
                  Enterprise Admin
                </Link>
              </li>
              <li>
                <Link href="/services" className="text-slate-300 hover:text-white transition">
                  Catalog Directory
                </Link>
              </li>
            </ul>
          </div>

          {/* POLICIES */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400 mb-4">
              POLICIES
            </h3>
            <ul className="space-y-2.5 text-sm">
              {POLICY_LINKS.map((item) => (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => openPolicyModal(item.key)}
                    className="text-slate-300 hover:text-white transition text-left cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} ConnectLn Services Inc. All rights reserved.</p>
          <p>Fixed-rate USD pricing · Verified Pros · NYC · ATX · SFO · LDN</p>
        </div>
      </footer>
    </div>
  );
}
