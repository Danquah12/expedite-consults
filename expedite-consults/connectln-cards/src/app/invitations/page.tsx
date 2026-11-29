"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Play, Sparkles } from "lucide-react";
import { INVITATION_OCCASIONS, INVITATION_TEMPLATES } from "@/lib/seed";
import type { InvitationTemplate } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { GoldZigzag } from "@/components/GoldZigzag";
import { TemplatePreviewThumb } from "@/components/TemplatePreviewThumb";
import { InvitationPreviewModal } from "@/components/InvitationPreviewModal";

export default function InvitationsPage() {
  const { lang, t } = useLanguage();
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [previewTemplate, setPreviewTemplate] =
    useState<InvitationTemplate | null>(null);

  const baseList = showAllTemplates
    ? INVITATION_TEMPLATES
    : INVITATION_TEMPLATES.filter((tpl) => tpl.featured);

  const filteredTemplates = selectedOccasion
    ? INVITATION_TEMPLATES.filter(
        (tpl) => tpl.occasion.toLowerCase() === selectedOccasion.toLowerCase()
      )
    : baseList;

  const displayTemplates =
    selectedOccasion && filteredTemplates.length === 0
      ? INVITATION_TEMPLATES
      : filteredTemplates;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <section className="mx-auto max-w-4xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C5] bg-[#F3F1EC] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7C6239]">
          <Sparkles className="h-3 w-3 text-[#B8935A]" />
          {t.invitationsPage.heroEyebrow}
        </span>
        <h1 className="mt-4 font-serif text-3xl font-semibold leading-tight text-[#1B2A4A] sm:text-5xl">
          {t.invitationsPage.heroTitle}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#5A6475] sm:text-base">
          {t.invitationsPage.heroSubtitle}
        </p>
        <GoldZigzag className="mx-auto mt-6 max-w-lg" />
      </section>

      {/* For Every Occasion (2x8 Grid) */}
      <section className="mt-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-[#1B2A4A]">
            {t.invitationsPage.forEveryOccasion}
          </h2>
          {selectedOccasion && (
            <button
              type="button"
              onClick={() => setSelectedOccasion(null)}
              className="rounded-full border border-[#D8D0C5] bg-white px-3 py-1 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
            >
              {t.invitationsPage.allOccasions}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {INVITATION_OCCASIONS.map((occ) => {
            const active = selectedOccasion === occ.id;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() =>
                  setSelectedOccasion((prev) =>
                    prev === occ.id ? null : occ.id
                  )
                }
                className={`flex flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition cursor-pointer ${
                  active
                    ? "border-[#1B2A4A] bg-[#1B2A4A] text-white shadow-sm"
                    : "border-[#E5E0D8] bg-white text-[#1B2A4A] hover:border-[#B8935A] hover:bg-[#F3F1EC]"
                }`}
              >
                <span className="text-xl">{occ.icon}</span>
                <span className="mt-1.5 text-xs font-semibold leading-tight">
                  {lang === "en" ? occ.nameEn : occ.nameFr}
                </span>
                <span
                  className={`mt-0.5 text-[10px] ${
                    active ? "text-[#D4B47C]" : "text-[#5A6475]"
                  }`}
                >
                  {lang === "en" ? occ.nameFr : occ.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Designs */}
      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-3xl font-semibold text-[#1B2A4A]">
              {t.invitationsPage.featuredDesigns}
            </h2>
            {selectedOccasion && (
              <p className="mt-0.5 text-xs text-[#5A6475]">
                Showing designs suited for{" "}
                <span className="font-semibold text-[#1B2A4A]">
                  {selectedOccasion}
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedOccasion(null);
              setShowAllTemplates((prev) => !prev);
            }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#7C6239] hover:text-[#1B2A4A] cursor-pointer"
          >
            <span>
              {showAllTemplates
                ? t.invitationsPage.showFeatured
                : t.invitationsPage.allTemplates}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {displayTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white shadow-xs transition-all hover:-translate-y-1 hover:border-[#B8935A] hover:shadow-lg"
            >
              {/* Animated Preview Thumbnail */}
              <div className="relative">
                <TemplatePreviewThumb template={tpl} />
                {tpl.badge && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#1B2A4A] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#F3DFB4]">
                    {tpl.badge}
                  </span>
                )}
                <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-[#1B2A4A] shadow-xs">
                  ${tpl.price}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl font-semibold text-[#1B2A4A]">
                      {tpl.name}
                    </h3>
                    <span className="text-xs text-[#7C6239]">
                      {tpl.nameFr}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#5A6475]">
                    {t.invitationsPage.opensLabel}:{" "}
                    <span className="font-semibold text-[#1B2A4A]">
                      {lang === "en" ? tpl.opensWith : tpl.opensWithFr}
                    </span>
                  </p>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewTemplate(tpl)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-2 text-xs font-semibold text-[#1B2A4A] transition hover:border-[#B8935A] hover:bg-[#F3F1EC] cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current text-[#7C6239]" />
                    {t.invitationsPage.previewBtn}
                  </button>

                  <Link
                    href={`/invitations/create?template=${encodeURIComponent(tpl.id)}`}
                    className="inline-flex items-center justify-center gap-1 rounded-full bg-[#1B2A4A] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#121D34]"
                  >
                    <span>{t.invitationsPage.useBtn}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live Sample Invite Showcase */}
      <section className="mt-14 rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
              {t.invitationsPage.liveExampleEyebrow}
            </p>
            <h3 className="mt-1 font-serif text-2xl font-semibold text-[#1B2A4A]">
              {t.invitationsPage.liveExampleTitle}
            </h3>
            <p className="mt-1 text-xs text-[#5A6475]">
              {t.invitationsPage.liveExampleDesc}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/invite/clara-liam-2027"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1B2A4A] bg-white px-4 py-2 text-xs font-semibold text-[#1B2A4A] hover:bg-[#EFECE6]"
            >
              {t.invitationsPage.openLiveInvite}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/invitations/create"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#121D34]"
            >
              {t.invitationsPage.customBuildCta}
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Animated Mobile Storybook Preview Modal */}
      <InvitationPreviewModal
        template={previewTemplate}
        onClose={() => setPreviewTemplate(null)}
      />
    </div>
  );
}
