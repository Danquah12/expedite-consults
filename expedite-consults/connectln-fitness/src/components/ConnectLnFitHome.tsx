"use client";

import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  Dumbbell,
  Flame,
  Globe,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Play,
  Quote,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  Utensils,
} from "lucide-react";
import ConsultationModal from "./ConsultationModal";
import { AboutGymArtwork, HeroAthleteArtwork } from "./FitnessArtwork";
import MacroCalculator from "./MacroCalculator";
import PricingSection from "./PricingSection";
import StoryModal from "./StoryModal";
import type { Consultation } from "@/lib/types";

const ABOUT_HIGHLIGHTS = [
  {
    title: "Certified Coach",
    subtitle: "NASM & ACSM Certified",
    icon: Award,
  },
  {
    title: "Goal-Oriented",
    subtitle: "Personalized Training Plans",
    icon: Target,
  },
  {
    title: "Client-Focused",
    subtitle: "200+ Success Stories",
    icon: Users,
  },
  {
    title: "Proven Results",
    subtitle: "95% Client Satisfaction",
    icon: TrendingUp,
  },
];

const SERVICES = [
  {
    title: "1-on-1 Personal Coaching",
    description:
      "Dedicated coaching with bespoke programming, live or video form correction, and weekly habit accountability built around your schedule.",
    badge: "Flagship",
    icon: Users,
    highlights: [
      "Custom split design",
      "Bi-weekly form audits",
      "Direct coach messaging",
    ],
  },
  {
    title: "Online Body Transformation",
    description:
      "Structured 12-to-24-week fat loss or lean recomposition roadmaps trusted by busy professionals across the USA and worldwide.",
    badge: "Most Popular",
    icon: Flame,
    highlights: [
      "Weekly weight & measurement tracking",
      "Adaptive cardio targets",
      "Travel-ready workouts",
    ],
  },
  {
    title: "Science-Based Nutrition Plans",
    description:
      "Flexible, real-food meal blueprints engineered around your exact TDEE, protein goals, and everyday food preferences.",
    badge: "Sustainable",
    icon: Utensils,
    highlights: [
      "Macro & calorie precision",
      "Omnivore / Plant-based options",
      "Smart dine-out swaps",
    ],
  },
  {
    title: "Strength & Conditioning",
    description:
      "Progressive overload mesocycles focused on barbell mastery, hypertrophy, and measurable strength PRs without joint burnout.",
    badge: "Performance",
    icon: Dumbbell,
    highlights: [
      "Periodized block loading",
      "Squat/Bench/Deadlift mechanics",
      "RPE autoregulation",
    ],
  },
  {
    title: "Mobility & Athletic Performance",
    description:
      "Bulletproof your shoulders, hips, and posterior chain while boosting explosive power, stamina, and injury resilience.",
    badge: "Longevity",
    icon: Activity,
    highlights: [
      "Joint stability protocols",
      "Endurance conditioning",
      "Desk-posture recovery",
    ],
  },
];

const TESTIMONIALS = [
  {
    name: "Tyler Henderson",
    role: "VP Engineering, Austin, TX",
    statBadge: "-31 lbs (14 kg) in 16 wks",
    program: "Transformation Pro",
    quote:
      "Marcus stripped away all the fitness noise. Hitting 185g of protein with quick Texas-grill prep made fat loss effortless. Down 4 waist sizes and deadlifting 365 lbs.",
    beforeStat: "198 lbs (90 kg) • 26% BF",
    afterStat: "167 lbs (76 kg) • 13.5% BF",
  },
  {
    name: "Sophia Martinez",
    role: "Creative Director, New York, NY",
    statBadge: "+16 lbs (7.3 kg) lean muscle",
    program: "1-on-1 Personal Coaching",
    quote:
      "I used to avoid heavy barbells and lived on crash salads. In 6 months with ConnectLn FitCoach, I built visible shoulder and back definition and eliminated my lower-back stiffness.",
    beforeStat: "114 lbs (51.7 kg) • Low energy",
    afterStat: "130 lbs (59 kg) • Athletic",
  },
  {
    name: "Liam O'Connor",
    role: "Fintech Founder, Chicago, IL",
    statBadge: "-25 lbs (11.3 kg) & 10k PR",
    program: "Elite 1-on-1",
    quote:
      "With 60-hour workweeks and constant flights, consistency seemed impossible. Marcus's 45-minute hotel workouts and daily check-ins kept me locked in every single week.",
    beforeStat: "205 lbs (93 kg) • Pre-diabetic",
    afterStat: "180 lbs (81.7 kg) • Peak markers",
  },
  {
    name: "Maya Chen",
    role: "Product Manager, Toronto, ON",
    statBadge: "-18 lbs (8.2 kg) in 14 wks",
    program: "Transformation Pro",
    quote:
      "The macro calculator and weekly video form audits changed everything. I kept dim sum Sundays with family while dropping body fat steadily without cardio burnout.",
    beforeStat: "148 lbs (67.1 kg) • 29% BF",
    afterStat: "130 lbs (58.9 kg) • 19% BF",
  },
  {
    name: "Oliver Grant",
    role: "Management Consultant, London, UK",
    statBadge: "+14 lbs (6.4 kg) & 315 lb Squat",
    program: "Elite 1-on-1",
    quote:
      "Coaching across time zones worked seamlessly via the ConnectLn portal. My strength numbers climbed every mesocycle while staying lean through European client travel.",
    beforeStat: "162 lbs (73.5 kg) • Plateaued",
    afterStat: "176 lbs (79.9 kg) • 12% BF",
  },
  {
    name: "Rachel Adams",
    role: "Physical Therapist, Austin, TX",
    statBadge: "-20 lbs (9.1 kg) Recomp",
    program: "Starter",
    quote:
      "Clean, evidence-based programming with zero fluff. Every hypertrophy block progressed logically and my energy levels stayed high through busy clinic days.",
    beforeStat: "156 lbs (70.8 kg) • Fatigued",
    afterStat: "136 lbs (61.7 kg) • Toned",
  },
];

const CONTACT_SLOTS = [
  "Morning (7:00 AM - 9:00 AM CST)",
  "Afternoon (12:00 PM - 2:00 PM CST)",
  "Evening (6:00 PM - 8:00 PM CST)",
  "Weekend Strategy Call",
];

export default function ConnectLnFitHome() {
  const [storyOpen, setStoryOpen] = useState(false);
  const [consultModalOpen, setConsultModalOpen] = useState(false);
  const [modalGoal, setModalGoal] = useState("Fat Loss & Body Recomposition");

  // Inline contact form state
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("Fat Loss & Body Transformation");
  const [preferredSlot, setPreferredSlot] = useState(CONTACT_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState<Consultation | null>(
    null
  );

  const handleApplyMacroGoal = (goalSummary: string) => {
    setModalGoal(goalSummary);
    setGoal(goalSummary);
    setConsultModalOpen(true);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSubmittedRecord(null);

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
        setErrorMsg(data.error ?? "Could not submit your booking.");
        return;
      }

      setSubmittedRecord(data.consultation);
      setName("");
      setPhone("");
      setEmail("");
      setNotes("");
    } catch {
      setErrorMsg("Network error while booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* 1. HERO SECTION */}
      <section
        id="home"
        className="hero-radial-glow relative overflow-hidden pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* Hero Left Column */}
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-red-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                ConnectLn Certified Performance Coach
              </div>

              <h1 className="mt-5 font-display text-7xl font-bold uppercase leading-[0.88] tracking-tight sm:text-8xl lg:text-[96px]">
                <span className="block text-[#EF4444]">MARCUS</span>
                <span className="block text-white">VANCE</span>
              </h1>

              <p className="mt-6 text-2xl font-bold tracking-tight sm:text-3xl">
                <span className="text-white">Transform Your Body. </span>
                <span className="text-[#EF4444]">Elevate Your Life.</span>
              </p>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-300 sm:text-lg">
                Ready to unlock your potential? Let&rsquo;s build the strongest,
                most confident version of yourself together — from Austin, TX to
                clients worldwide.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => setConsultModalOpen(true)}
                  className="crimson-cta-glow inline-flex items-center gap-2.5 rounded-xl bg-[#DC2626] px-7 py-4 text-sm font-bold text-white transition hover:bg-[#EF4444] sm:text-base"
                >
                  Book a Free Consultation
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setStoryOpen(true)}
                  className="inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-white/[0.04] px-6 py-4 text-sm font-semibold text-white transition hover:border-red-500/60 hover:bg-white/[0.08] sm:text-base"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-600/20 text-red-400">
                    <Play className="h-3.5 w-3.5 fill-current" />
                  </span>
                  Watch My Story
                </button>
              </div>
            </div>

            {/* Hero Right Column */}
            <div className="lg:col-span-6">
              <HeroAthleteArtwork />
            </div>
          </div>

          {/* Bottom Overlay Frosted Dark Glass 3-Card Bar */}
          <div className="relative z-20 mt-10 rounded-2xl border border-white/10 bg-black/65 p-3 shadow-2xl backdrop-blur-xl sm:p-4 lg:-mt-6">
            <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] px-5 py-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600/15 text-[#EF4444] ring-1 ring-red-500/30">
                  <Award className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    6+ Years
                  </div>
                  <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Experience
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] px-5 py-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600/15 text-[#EF4444] ring-1 ring-red-500/30">
                  <Users className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    200+
                  </div>
                  <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Global Clients
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] px-5 py-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600/15 text-[#EF4444] ring-1 ring-red-500/30">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                    95%
                  </div>
                  <div className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                    Success Rate
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ABOUT SECTION (Clean White Background) */}
      <section id="about" className="bg-white py-20 text-slate-900 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Left Column: Moody Barbell Artwork + Overlapping Crimson Square Badge */}
            <div className="lg:col-span-5">
              <AboutGymArtwork />
            </div>

            {/* Right Column: Copy + 2x2 Elevated White Cards */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-600 ring-1 ring-red-200">
                About ConnectLn FitCoach
              </span>
              <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-slate-950 sm:text-5xl">
                Science-Backed Coaching.{" "}
                <span className="text-[#DC2626]">Lasting Discipline.</span>
              </h2>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-600">
                <p>
                  Whether you&rsquo;re a beginner or a seasoned athlete,
                  I&rsquo;ll help you hit your goals with personalized training
                  and nutrition blueprints.
                </p>
                <p>
                  My approach combines science-based training methods with
                  sustainable lifestyle changes. I believe fitness isn&rsquo;t
                  just about the physical transformation — it&rsquo;s about
                  building mental resilience, confidence, and a lifelong
                  commitment to health.
                </p>
                <p>
                  From fat loss journeys to muscle-building transformations,
                  I&rsquo;ve helped hundreds of clients across North America and
                  Europe achieve results they never thought possible.
                </p>
              </div>

              {/* 2x2 Elevated White Cards with Soft Drop Shadow & Red Icon Badges */}
              <div className="mt-9 grid gap-4 sm:grid-cols-2">
                {ABOUT_HIGHLIGHTS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-[0_14px_35px_-12px_rgba(15,23,42,0.12)] ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:ring-red-200"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-md shadow-red-600/25">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-950">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. SERVICES SECTION */}
      <section
        id="services"
        className="bg-[#F8FAFC] py-20 text-slate-900 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-600 ring-1 ring-red-200">
                <Dumbbell className="h-3.5 w-3.5" />
                Coaching Specialties
              </span>
              <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-slate-950 sm:text-5xl">
                Elite Coaching <span className="text-[#DC2626]">Services</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              Every training block and nutrition protocol is built from scratch
              around your body composition, equipment access, and recovery
              capacity.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:border-red-300 hover:shadow-xl"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] transition group-hover:bg-[#DC2626] group-hover:text-white">
                        <Icon className="h-6 w-6" />
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        {service.badge}
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-2xl font-bold uppercase tracking-tight text-slate-950">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                      {service.description}
                    </p>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-4">
                    <ul className="space-y-2">
                      {service.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-center gap-2 text-xs font-medium text-slate-700"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
                          {hl}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}

            {/* 6th Grid Card: Direct CTA Card */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#07070A] p-7 text-white shadow-xl ring-1 ring-white/10">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-red-400">
                  Not Sure Where to Start?
                </span>
                <h3 className="mt-5 font-display text-3xl font-bold uppercase tracking-tight">
                  Get Your Custom{" "}
                  <span className="text-[#EF4444]">90-Day Gameplan</span>
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-zinc-300">
                  Hop on a free 20-minute discovery call. We&rsquo;ll audit your
                  current diet, training split, and timeline — zero pressure.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConsultModalOpen(true)}
                className="crimson-cta-glow mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#EF4444]"
              >
                Book Free Discovery Call
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE MACRO & TDEE CALCULATOR */}
      <MacroCalculator onApplyGoal={handleApplyMacroGoal} />

      {/* 5. PRICING SECTION */}
      <PricingSection />

      {/* 6. TESTIMONIALS SECTION */}
      <section
        id="testimonials"
        className="bg-[#0B0B10] py-20 text-white sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-400">
                <TrendingUp className="h-3.5 w-3.5" />
                Verified Transformations
              </span>
              <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-white sm:text-5xl">
                Real People.{" "}
                <span className="text-[#EF4444]">Measurable Proof.</span>
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-zinc-400">
              Over 200+ US &amp; global clients coached with a 95% satisfaction
              rate across fat loss, muscle hypertrophy, and executive strength
              programs.
            </p>
          </div>

          <div className="mt-12 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#12121A] p-7 shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#DC2626] px-3.5 py-1 text-xs font-bold tracking-wide text-white shadow-md shadow-red-600/30">
                      {t.statBadge}
                    </span>
                    <Quote className="h-5 w-5 text-red-500/50" />
                  </div>

                  <p className="mt-5 text-sm leading-relaxed text-zinc-300">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>

                <div className="mt-6 border-t border-white/10 pt-5">
                  <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-black/45 p-3 text-xs">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
                        Before
                      </span>
                      <span className="font-semibold text-zinc-300">
                        {t.beforeStat}
                      </span>
                    </div>
                    <div className="border-l border-white/10 pl-3">
                      <span className="block text-[10px] uppercase tracking-wider text-red-400">
                        After
                      </span>
                      <span className="font-bold text-white">
                        {t.afterStat}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-white">
                        {t.name}
                      </div>
                      <div className="text-xs text-zinc-400">{t.role}</div>
                    </div>
                    <span className="text-[11px] font-semibold text-red-400">
                      {t.program}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. CONTACT & FREE CONSULTATION BOOKING */}
      <section id="contact" className="bg-white py-20 text-slate-900 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            {/* Left Info Column */}
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-red-600 ring-1 ring-red-200">
                <CalendarCheck className="h-3.5 w-3.5" />
                Free Strategy Call
              </span>
              <h2 className="mt-4 font-display text-4xl font-bold uppercase tracking-tight text-slate-950 sm:text-5xl">
                Ready to Start?{" "}
                <span className="text-[#DC2626]">Let&rsquo;s Talk.</span>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Book your complimentary 1-on-1 consultation with Coach Marcus
                Vance. We&rsquo;ll map out your training split, calorie target,
                and realistic 12-week milestones.
              </p>

              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Direct Line &amp; SMS
                    </div>
                    <div className="text-sm font-bold text-slate-950">
                      +1 (512) 555-0176
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Coaching Desk
                    </div>
                    <div className="text-sm font-bold text-slate-950">
                      coach@connectln.app
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Studio &amp; Online
                    </div>
                    <div className="text-sm font-bold text-slate-950">
                      Austin, TX &middot; Global Online Coaching
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Booking Form */}
            <div className="lg:col-span-7">
              <div className="rounded-3xl bg-[#07070A] p-7 text-white shadow-2xl sm:p-10">
                <h3 className="font-display text-2xl font-bold uppercase tracking-tight">
                  Book Your Free Consultation
                </h3>
                <p className="mt-1 text-sm text-zinc-400">
                  Fill out the form below — confirmation is saved immediately in
                  our Coach Portal.
                </p>

                {submittedRecord && (
                  <div className="mt-5 flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <div className="font-bold text-white">
                        Consultation Reserved ({submittedRecord.id})
                      </div>
                      <p className="mt-0.5 text-xs text-emerald-200/90">
                        Thanks {submittedRecord.name}! We&rsquo;ll reach out on{" "}
                        {submittedRecord.phone} for your{" "}
                        {submittedRecord.preferredSlot} slot.
                      </p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Jordan Carter"
                        className="w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        Phone / SMS
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 (512) 555-0199"
                        className="w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@domain.com"
                        className="w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-slot"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                      >
                        Preferred Slot
                      </label>
                      <select
                        id="contact-slot"
                        value={preferredSlot}
                        onChange={(e) => setPreferredSlot(e.target.value)}
                        className="w-full rounded-xl border border-white/10 bg-[#111118] px-3.5 py-3 text-sm text-white outline-none transition focus:border-red-500"
                      >
                        {CONTACT_SLOTS.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-goal"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                    >
                      Primary Fitness Goal
                    </label>
                    <input
                      id="contact-goal"
                      type="text"
                      required
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      placeholder="e.g. Fat Loss (-22 lbs / 10 kg), Lean Muscle Gain, Strength"
                      className="w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-notes"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                    >
                      Notes &amp; Current Routine
                    </label>
                    <textarea
                      id="contact-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Tell Coach Marcus about your current workout days, injuries, or food preferences..."
                      className="w-full rounded-xl border border-white/10 bg-[#111118] px-4 py-3 text-sm text-white outline-none transition focus:border-red-500"
                    />
                  </div>

                  {errorMsg && (
                    <p className="rounded-xl bg-red-500/15 px-4 py-2.5 text-xs text-red-300">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="crimson-cta-glow inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#EF4444] disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Confirming Booking...
                      </>
                    ) : (
                      <>
                        Book Free Consultation
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRAINER FOOTER */}
      <footer className="border-t border-white/10 bg-[#07070A] py-12 text-zinc-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <div className="text-xl font-bold tracking-tight">
                <span className="text-[#EF4444]">Fit with</span>{" "}
                <span className="text-white">ConnectLn</span>
              </div>
              <p className="mt-1.5 text-xs text-zinc-500">
                Marcus Vance &bull; ConnectLn Certified Performance &amp;
                Nutrition Coach &bull; Austin, TX
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
              <a href="#home" className="hover:text-white">
                Home
              </a>
              <a href="#about" className="hover:text-white">
                About
              </a>
              <a href="#services" className="hover:text-white">
                Services
              </a>
              <a href="#calculator" className="hover:text-white">
                Macro Calculator
              </a>
              <a href="#pricing" className="hover:text-white">
                Pricing
              </a>
              <a href="#testimonials" className="hover:text-white">
                Testimonials
              </a>
              <a
                href="https://fit.connectln.app"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white"
              >
                <Globe className="h-3.5 w-3.5 text-red-400" />
                fit.connectln.app
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-red-400 hover:text-red-300"
              >
                <Instagram className="h-3.5 w-3.5" />
                @connectln.fit
              </a>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-xs text-zinc-500 sm:flex-row">
            <span>
              &copy; {new Date().getFullYear()} ConnectLn FitCoach. All rights
              reserved.
            </span>
            <span>Transform Your Body. Elevate Your Life.</span>
          </div>
        </div>
      </footer>

      <StoryModal
        open={storyOpen}
        onClose={() => setStoryOpen(false)}
        onBookConsultation={() => setConsultModalOpen(true)}
      />

      <ConsultationModal
        key={modalGoal}
        open={consultModalOpen}
        onClose={() => setConsultModalOpen(false)}
        defaultGoal={modalGoal}
      />
    </>
  );
}
