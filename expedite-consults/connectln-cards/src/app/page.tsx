"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, X } from "lucide-react";
import { CARD_OCCASIONS, GREETING_CARDS } from "@/lib/seed";
import type { CardOccasionId } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { GoldZigzag } from "@/components/GoldZigzag";
import { CardArtwork } from "@/components/CardArtwork";

export default function CardsHomePage() {
  const { lang, t } = useLanguage();
  const [selectedOccasion, setSelectedOccasion] =
    useState<CardOccasionId | null>(null);

  const visibleCards = selectedOccasion
    ? GREETING_CARDS.filter((c) => c.occasion === selectedOccasion)
    : GREETING_CARDS;

  const activeOccasionObj = selectedOccasion
    ? CARD_OCCASIONS.find((o) => o.id === selectedOccasion)
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      {/* Top Fine-Stationery Tagline Band */}
      <section className="mx-auto max-w-4xl text-center">
        <GoldZigzag className="mb-5" />
        <h1 className="font-serif text-2xl font-medium leading-snug text-[#1B2A4A] sm:text-4xl">
          {t.home.tagline}
        </h1>
        <p className="mt-2.5 text-sm text-[#7C6239]">
          {t.home.subTagline}
        </p>
      </section>

      {/* 12 Occasion Grid (2x6 on desktop) */}
      <section className="mt-10" aria-label="Occasions">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
            {t.home.occasionsTitle}
          </h2>
          {selectedOccasion && (
            <button
              type="button"
              onClick={() => setSelectedOccasion(null)}
              className="inline-flex items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-3 py-1 text-xs font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
            >
              <X className="h-3 w-3" />
              {t.home.clearFilter}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {CARD_OCCASIONS.map((occ) => {
            const isSelected = selectedOccasion === occ.id;
            return (
              <button
                key={occ.id}
                type="button"
                onClick={() =>
                  setSelectedOccasion((prev) =>
                    prev === occ.id ? null : occ.id
                  )
                }
                className={`group flex flex-col items-center justify-center rounded-2xl border px-3 py-4 text-center transition-all cursor-pointer ${
                  isSelected
                    ? "border-[#1B2A4A] bg-[#1B2A4A] text-white shadow-md -translate-y-0.5"
                    : "border-[#E5E0D8] bg-white text-[#1B2A4A] hover:border-[#B8935A] hover:bg-[#F3F1EC] hover:-translate-y-0.5"
                }`}
              >
                <span className="text-2xl transition-transform group-hover:scale-110">
                  {occ.icon}
                </span>
                <span
                  className={`mt-2 text-sm font-semibold ${
                    isSelected ? "text-white" : "text-[#1B2A4A]"
                  }`}
                >
                  {lang === "en" ? occ.nameEn : occ.nameFr}
                </span>
                <span
                  className={`mt-0.5 text-[11px] ${
                    isSelected ? "text-[#D4B47C]" : "text-[#5A6475]"
                  }`}
                >
                  {lang === "en" ? occ.nameFr : occ.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Loved This Week / Filtered Cards Grid */}
      <section className="mt-14">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
            {activeOccasionObj
              ? `${activeOccasionObj.nameEn} · ${activeOccasionObj.nameFr}`
              : t.home.lovedEyebrow}
          </p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1B2A4A] sm:text-4xl">
            {activeOccasionObj
              ? lang === "en"
                ? `${activeOccasionObj.nameEn} Cards`
                : `Cartes · ${activeOccasionObj.nameFr}`
              : t.home.lovedThisWeek}
          </h2>
          <p className="mt-1 text-sm text-[#5A6475]">{t.home.lovedSubtitle}</p>
          <GoldZigzag className="mx-auto mt-4 max-w-md" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visibleCards.map((card) => (
            <Link
              key={card.id}
              href={`/cards/${card.id}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white p-3.5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#B8935A] hover:shadow-lg"
            >
              {/* Artwork Container */}
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#F3F1EC]">
                <CardArtwork
                  artworkKey={card.artworkKey}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {card.popular && (
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#1B2A4A]/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white shadow-sm backdrop-blur-xs">
                    <Sparkles className="h-2.5 w-2.5 text-[#D4B47C]" />
                    {t.home.popular}
                  </span>
                )}
              </div>

              {/* Card Metadata */}
              <div className="mt-3.5 flex flex-1 flex-col justify-between px-1">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl font-semibold text-[#1B2A4A] group-hover:text-[#7C6239]">
                      {lang === "en" ? card.titleEn : card.titleFr}
                    </h3>
                    <span className="text-xs font-medium text-[#7C6239]">
                      {lang === "en" ? card.titleFr : card.titleEn}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#5A6475]">
                    {lang === "en" ? card.taglineEn : card.taglineFr}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[#ECE8E0] pt-2.5 text-xs">
                  <span className="font-semibold text-[#1B2A4A]">
                    {t.home.cardFrom} ${card.price.toFixed(2)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#7C6239] transition-transform group-hover:translate-x-0.5">
                    {t.home.personalize}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Digital Invitations Cross-Sell Banner */}
      <section className="mt-16 overflow-hidden rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 sm:p-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6E0D4] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#7C6239]">
              <Sparkles className="h-3 w-3" />
              {t.home.animatedBadge}
            </span>
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#1B2A4A] sm:text-3xl">
              {t.home.exploreInvitesTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5A6475]">
              {t.home.exploreInvitesDesc}
            </p>
          </div>

          <Link
            href="/invitations"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1B2A4A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#121D34]"
          >
            <span>{t.home.exploreInvitesCta}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
