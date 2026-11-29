"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle, Sparkles, X } from "lucide-react";
import type { DiscoveredLead } from "@/lib/types";

interface WhatsAppPitchModalProps {
  lead: DiscoveredLead | null;
  onClose: () => void;
}

type PitchTone = "Consultative" | "Direct ROI" | "Friendly Audit";

function buildPitch(lead: DiscoveredLead, tone: PitchTone): string {
  if (tone === "Direct ROI") {
    return lead.hasWebsite
      ? `Hi ${lead.businessName} team! We noticed your strong ${lead.rating}★ rating (${lead.reviewCount} reviews) in ${lead.city}. We specialize in ${lead.recommendedService} and spotted 3 quick conversion fixes on your site that typically lift inbound calls by 35%+ in 45 days. Can I send a 60-second audit video?`
      : `Hi ${lead.businessName} team! You have ${lead.reviewCount} great Google reviews in ${lead.city} (${lead.rating}★), but customers searching online can't find a website to book with you directly. Our ${lead.recommendedService} launches in 7 days so you capture those emergency calls. Open to a quick preview?`;
  }
  if (tone === "Friendly Audit") {
    return `Hello ${lead.businessName}! 👋 Saw your profile in ${lead.city} — ${lead.rating} stars across ${lead.reviewCount} reviews is awesome! I put together a quick digital growth checklist for ${lead.category} businesses (${lead.recommendedService}). Mind if I share it here on WhatsApp?`;
  }
  return `Hi ${lead.businessName}, this is the ConnectLn LeadGen AI team. While researching top ${lead.category} providers in ${lead.city}, we noticed ${
    lead.hasWebsite
      ? "a few high-impact SEO & mobile speed opportunities on your website"
      : "you currently don't have a dedicated website linked to capture online bookings"
  }. We recommend our ${lead.recommendedService}. Would you like a free tailored roadmap this week?`;
}

export function WhatsAppPitchModal({ lead, onClose }: WhatsAppPitchModalProps) {
  const [tone, setTone] = useState<PitchTone>("Consultative");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (lead) {
      setMessage(buildPitch(lead, tone));
      setCopied(false);
    }
  }, [lead, tone]);

  if (!lead) return null;

  const digits = lead.phone.replace(/\D/g, "");
  const waUrl = `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#ECFDF5]/60 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10B981] text-white">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Outreach / WhatsApp Quick Pitch
              </h3>
              <p className="text-xs text-slate-600">
                {lead.businessName} · {lead.phone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-600 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
              AI Pitch Tone:
            </span>
            <div className="flex items-center gap-1.5">
              {(["Consultative", "Direct ROI", "Friendly Audit"] as PitchTone[]).map(
                (item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTone(item)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      tone === item
                        ? "bg-[#2563EB] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Editable Outreach Message
            </label>
            <textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm text-slate-800 focus:border-[#10B981] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  Copied Pitch!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Message
                </>
              )}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-600 transition"
            >
              <MessageCircle className="h-4 w-4" />
              Open in WhatsApp
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
