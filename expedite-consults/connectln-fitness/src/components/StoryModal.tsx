"use client";

import { ArrowRight, Award, Flame, X } from "lucide-react";

interface StoryModalProps {
  open: boolean;
  onClose: () => void;
  onBookConsultation: () => void;
}

const MILESTONES = [
  {
    year: "2019",
    title: "The Competitive Spark",
    desc: "Started strength athletics and earned foundational NASM certification after transforming my own physique from 128 lbs (58 kg) skinny-fat to stage-ready conditioning.",
  },
  {
    year: "2021",
    title: "ACSM & Science-First Nutrition",
    desc: "Added ACSM specialization and designed flexible, real-world macro protocols so clients never have to give up family dinners or travel routines.",
  },
  {
    year: "2024–Present",
    title: "200+ Life-Changing Transformations",
    desc: "Coached busy founders, engineers, and competitive lifters across the USA and globally with a 95% client satisfaction rate.",
  },
];

export default function StoryModal({
  open,
  onClose,
  onBookConsultation,
}: StoryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#0B0B10] text-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#111118] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600/20 text-red-500">
              <Flame className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-red-400">
                Coach Origin Story
              </p>
              <h3
                id="story-modal-title"
                className="font-display text-xl font-bold uppercase tracking-tight"
              >
                Marcus Vance — Beyond the Barbell
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close story modal"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6 sm:p-8">
          <div className="rounded-xl border border-red-500/25 bg-gradient-to-r from-red-950/40 to-transparent p-5">
            <p className="text-sm italic leading-relaxed text-zinc-200">
              &ldquo;Fitness isn&rsquo;t about punishing yourself for 30 days.
              It&rsquo;s about engineering strength, metabolic health, and
              unshakable self-confidence that carries over into your career and
              relationships.&rdquo;
            </p>
            <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-red-400">
              <Award className="h-4 w-4" />
              Marcus Vance • ConnectLn Certified Performance Coach
            </div>
          </div>

          <div className="space-y-4">
            {MILESTONES.map((m) => (
              <div
                key={m.year}
                className="flex gap-4 rounded-xl border border-white/10 bg-white/[0.02] p-4"
              >
                <span className="shrink-0 rounded-lg bg-red-600/15 px-3 py-1 font-display text-sm font-bold text-red-400">
                  {m.year}
                </span>
                <div>
                  <h4 className="text-sm font-bold text-white">{m.title}</h4>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {m.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/5 hover:text-white"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookConsultation();
              }}
              className="crimson-cta-glow inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#EF4444]"
            >
              Book Your Free Consultation
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
