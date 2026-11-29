"use client";

import React, { useEffect, useState } from "react";
import { ArrowUp, CheckCircle2, MessageSquare, Phone, Send, X } from "lucide-react";

export function FloatingWidgets() {
  const [showTop, setShowTop] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [quickMessage, setQuickMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sentRef, setSentRef] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    function handleScroll() {
      setShowTop(window.scrollY > 220);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleQuickSend(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !phone.trim()) {
      setError("Please add your name & phone number.");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: "Live Concierge",
          fullName: name,
          phone,
          targetCountry: "General Advisory",
          message:
            quickMessage || "Quick message from ConnectLn Global Desk chat drawer.",
        }),
      });
      const data = (await res.json()) as { referenceId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to send message.");
      } else {
        setSentRef(data.referenceId ?? "CLM-INQ-2026-NEW");
      }
    } catch {
      setError("Network error while sending.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Bottom-left: Circular Navy Scroll-to-Top Button */}
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Scroll to top"
        className={`fixed bottom-6 left-6 z-40 w-12 h-12 rounded-full bg-[#1E3A8A] text-white shadow-lg border border-blue-700/40 flex items-center justify-center hover:bg-[#17307A] transition-all cursor-pointer ${
          showTop ? "opacity-100 translate-y-0" : "opacity-85 hover:opacity-100"
        }`}
      >
        <ArrowUp className="w-5 h-5" />
      </button>

      {/* Bottom-right: ConnectLn Global Desk Floating Chat Widget */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        {drawerOpen && (
          <div className="w-[330px] sm:w-[360px] rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="bg-[#0F766E] px-4 py-3.5 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#10B981] flex items-center justify-center text-white font-bold">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">
                    ConnectLn Global Desk
                  </p>
                  <p className="text-[11px] text-emerald-100">
                    Online • Replies in minutes
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close ConnectLn Global Desk chat"
                className="rounded-lg p-1 text-emerald-100 hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 space-y-3">
              {/* Incoming advisor greeting bubble */}
              <div className="rounded-xl rounded-tl-none bg-white p-3 shadow-2xs border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-[#0F766E] mb-1">
                  Global Mobility Specialist
                </p>
                Hello! Looking for US &amp; international visa-sponsored roles, F-1/global study admissions, or visit visa assistance? Send a message below or call our New York HQ.
              </div>

              {sentRef ? (
                <div className="rounded-xl bg-white p-4 border border-emerald-200 text-center space-y-2.5">
                  <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                  <p className="text-xs font-bold text-slate-900">
                    Message Logged ({sentRef})
                  </p>
                  <p className="text-[11px] text-slate-600">
                    A ConnectLn mobility specialist will reach out shortly.
                  </p>
                  <a
                    href="tel:+12125550194"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-bold text-white hover:bg-[#059669]"
                  >
                    <Phone className="w-4 h-4" />
                    Call +1 (212) 555-0194
                  </a>
                </div>
              ) : (
                <form onSubmit={handleQuickSend} className="space-y-2.5">
                  {error && (
                    <p className="text-[11px] font-medium text-[#D92D20] bg-red-50 px-2.5 py-1.5 rounded-lg border border-red-200">
                      {error}
                    </p>
                  )}
                  <input
                    type="text"
                    placeholder="Your Name *"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  />
                  <input
                    type="tel"
                    placeholder="Phone Number (+1...) *"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  />
                  <textarea
                    rows={2}
                    placeholder="How can we help? (e.g. USA H-1B, UK Nurse, Study Visa)"
                    value={quickMessage}
                    onChange={(e) => setQuickMessage(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={sending}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A8A] px-3 py-2 text-xs font-bold text-white hover:bg-[#17307A] disabled:opacity-60 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {sending ? "Sending..." : "Send"}
                    </button>
                    <a
                      href="tel:+12125550194"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2 text-xs font-bold text-white hover:bg-[#059669]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      Call Desk
                    </a>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label="Open ConnectLn Global Desk Chat"
          className="relative w-14 h-14 rounded-full bg-[#10B981] text-white shadow-xl flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#D92D20] text-white text-xs font-extrabold flex items-center justify-center border-2 border-white shadow-sm">
            1
          </span>
        </button>
      </div>
    </>
  );
}
