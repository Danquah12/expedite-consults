"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle2, Loader2, X } from "lucide-react";
import type { Consultation } from "@/lib/types";

interface ConsultationModalProps {
  open: boolean;
  onClose: () => void;
  defaultGoal?: string;
}

const SLOTS = [
  "Morning (7:00 AM - 9:00 AM CST)",
  "Afternoon (12:00 PM - 2:00 PM CST)",
  "Evening (6:00 PM - 8:00 PM CST)",
  "Weekend Strategy Call",
];

export default function ConsultationModal({
  open,
  onClose,
  defaultGoal = "Fat Loss & Body Recomposition",
}: ConsultationModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState(defaultGoal);
  const [preferredSlot, setPreferredSlot] = useState(SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [booked, setBooked] = useState<Consultation | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          email,
          goal,
          preferredSlot,
          notes,
        }),
      });
      const data = (await res.json()) as {
        consultation?: Consultation;
        error?: string;
      };
      if (!res.ok || !data.consultation) {
        setErrorMsg(data.error ?? "Unable to schedule consultation.");
        return;
      }
      setBooked(data.consultation);
      setName("");
      setPhone("");
      setEmail("");
      setNotes("");
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consult-modal-title"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0D0D12] p-6 text-white shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={() => {
            setBooked(null);
            onClose();
          }}
          aria-label="Close booking modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {booked ? (
          <div className="py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3
              id="consult-modal-title"
              className="mt-4 font-display text-3xl font-bold uppercase"
            >
              Discovery Call Booked!
            </h3>
            <p className="mt-2 text-sm text-zinc-300">
              Coach Marcus&rsquo;s team has reserved your free 1-on-1 strategy
              slot for{" "}
              <span className="font-semibold text-white">
                {booked.preferredSlot}
              </span>
              .
            </p>
            <div className="mt-5 rounded-xl border border-white/10 bg-black/40 p-4 text-left text-xs text-zinc-300">
              <div className="flex justify-between py-1">
                <span className="text-zinc-400">Reference ID</span>
                <span className="font-mono font-semibold text-white">
                  {booked.id}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-zinc-400">Goal</span>
                <span className="text-red-400">{booked.goal}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBooked(null);
                onClose();
              }}
              className="mt-6 w-full rounded-xl bg-[#DC2626] px-5 py-3 text-sm font-bold text-white hover:bg-[#EF4444]"
            >
              Back to ConnectLn FitCoach
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-red-400">
              <CalendarCheck className="h-4 w-4" />
              100% Free 20-Min Strategy Call
            </div>
            <h3
              id="consult-modal-title"
              className="mt-1 font-display text-3xl font-bold uppercase"
            >
              Book Your Free Consultation
            </h3>
            <p className="mt-1 text-sm text-zinc-400">
              Share your training history and goals — walk away with an
              actionable 90-day roadmap.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Phone / SMS
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (512) 555-0199"
                    className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Goal
                  </label>
                  <input
                    type="text"
                    required
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Preferred Slot
                  </label>
                  <select
                    value={preferredSlot}
                    onChange={(e) => setPreferredSlot(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#07070A] px-3 py-2.5 text-sm text-white outline-none focus:border-red-500"
                  >
                    {SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Current routine, injuries, or dietary preferences..."
                  className="w-full rounded-xl border border-white/10 bg-[#07070A] px-4 py-2.5 text-sm text-white outline-none focus:border-red-500"
                />
              </div>

              {errorMsg && (
                <p className="rounded-lg bg-red-500/15 px-3 py-2 text-xs text-red-300">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="crimson-cta-glow inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#EF4444] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Booking Your Slot...
                  </>
                ) : (
                  "Confirm Free Consultation"
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
