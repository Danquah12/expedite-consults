"use client";

import React, { useState } from "react";
import { ArrowUp, CheckCircle2, Loader2, Mail, MessageSquare, Send, X } from "lucide-react";

const QUICK_TOPICS = [
  "Custom Software / SaaS",
  "Mobile App Build",
  "AI & LLM Integration",
  "Digital Marketing / Influencers",
];

export default function FloatingWidgets() {
  const [deskOpen, setDeskOpen] = useState(false);
  const [topic, setTopic] = useState(QUICK_TOPICS[0]);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState(
    "Hi ConnectLn Studio, I'd like to discuss a new digital project."
  );
  const [sending, setSending] = useState(false);
  const [sentCode, setSentCode] = useState<string | null>(null);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveLiveDeskBrief = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: name.trim() || "Live Desk Visitor",
          email: contact.includes("@") ? contact.trim() : "livedesk-lead@connectln.app",
          company: "Direct Live Desk Inquiry",
          phone: contact.includes("@") ? "" : contact.trim(),
          services: [topic],
          complexity: "Enterprise Scale",
          velocity: "Standard",
          estimatedBudgetRange: "$35k–$75k",
          estimatedTimeline: "6–10 Weeks",
          projectBrief: message.trim(),
          source: "Live Desk Quick Brief",
        }),
      });

      const data = (await response.json()) as {
        consultation?: { referenceCode: string };
      };
      setSentCode(data.consultation?.referenceCode ?? "CL-DESK-SENT");
    } catch {
      setSentCode("CL-DESK-QUEUED");
    } finally {
      setSending(false);
    }
  };

  const mailtoDirectUrl = `mailto:studio@connectln.app?subject=${encodeURIComponent(
    `[ConnectLn Live Desk] ${topic}`
  )}&body=${encodeURIComponent(message)}`;

  return (
    <>
      {/* Bottom-Left Lavender-White Scroll-to-Top FAB */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        title="Back to top"
        className="fixed bottom-6 left-6 z-40 flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/70 bg-[#EAEDFF] text-[#2563EB] shadow-lg shadow-black/40 transition-all hover:scale-105 hover:bg-white active:scale-95"
      >
        <ArrowUp className="h-5 w-5 stroke-[2.4]" />
      </button>

      {/* Bottom-Right Green ConnectLn Live Desk FAB */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        {deskOpen && (
          <div
            className="w-[330px] rounded-2xl border border-[#263042] bg-[#12151E] p-4 text-slate-100 shadow-2xl sm:w-[360px]"
            role="dialog"
            aria-label="ConnectLn Live Desk"
          >
            <div className="flex items-center justify-between border-b border-[#1F2430] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#22C55E] text-white">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-bold text-white">
                    ConnectLn Live Desk
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#22C55E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                    Chat with Studio &bull; +1 (415) 555-0182
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeskOpen(false);
                  setSentCode(null);
                }}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-[#1F2430] hover:text-white"
                aria-label="Close ConnectLn Live Desk"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {sentCode ? (
              <div className="py-5 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-[#22C55E]" />
                <p className="mt-2 text-sm font-semibold text-white">
                  Quick Brief Sent ({sentCode})
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Our San Francisco &amp; New York studio desk has received your inquiry and will reply shortly.
                </p>
                <a
                  href={mailtoDirectUrl}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#22C55E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#16A34A]"
                >
                  Email studio@connectln.app
                  <Mail className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <form onSubmit={handleSaveLiveDeskBrief} className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_TOPICS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTopic(item)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        topic === item
                          ? "border-[#22C55E] bg-[#22C55E]/15 text-[#4ADE80]"
                          : "border-[#1F2430] bg-[#0B0D12] text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="rounded-lg border border-[#1F2430] bg-[#0B0D12] px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-[#22C55E] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="US/Global phone or email"
                    className="rounded-lg border border-[#1F2430] bg-[#0B0D12] px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-lg border border-[#1F2430] bg-[#0B0D12] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#22C55E] focus:outline-none"
                  placeholder="Type your message..."
                />

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={sending}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#22C55E] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#16A34A] disabled:opacity-60"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Send to Live Desk
                  </button>
                  <a
                    href={mailtoDirectUrl}
                    className="inline-flex items-center gap-1 rounded-full border border-[#1F2430] bg-[#0B0D12] px-3 py-2 text-xs font-medium text-slate-300 hover:border-[#22C55E] hover:text-white"
                    title="Email studio@connectln.app"
                  >
                    <Mail className="h-3.5 w-3.5" />
                  </a>
                </div>
              </form>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setDeskOpen((prev) => !prev)}
          aria-label="Chat with Studio — ConnectLn Live Desk"
          title="Chat with Studio"
          className="flex h-14 cursor-pointer items-center gap-2.5 rounded-full bg-[#22C55E] px-4 text-white shadow-xl shadow-[#22C55E]/30 transition-transform hover:scale-105 hover:bg-[#16A34A] active:scale-95"
        >
          {deskOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <>
              <MessageSquare className="h-6 w-6" />
              <span className="hidden text-xs font-bold tracking-wide sm:inline">
                Chat with Studio
              </span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
