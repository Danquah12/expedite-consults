"use client";

import React from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { GoldZigzag } from "@/components/GoldZigzag";
import { useLanguage } from "@/components/LanguageProvider";

export default function PricingPage() {
  const { lang, t } = useLanguage();

  const plans =
    lang === "fr"
      ? [
          {
            name: "Carte en Coton",
            nameSub: "Cotton Keepsake Card",
            price: "$4.99",
            unit: "par carte · envoi inclus",
            highlight: false,
            ctaLabel: "Choisir une carte",
            ctaHref: "/",
            features: [
              "Papier coton d'archive 350gsm",
              "Impression bilingue anglais & français",
              "Enveloppe assortie + sceau de cire doré",
              "Envoi suivi États-Unis, Canada & Europe",
            ],
          },
          {
            name: "Invitation Classique Animée",
            nameSub: "Animated Heritage Invite",
            price: "$14",
            unit: "tarif unique · invités illimités",
            highlight: false,
            ctaLabel: "Découvrir les modèles à $14",
            ctaHref: "/invitations",
            features: [
              "Ouverture Volets Classiques ou Rideau de Velours",
              "Programme des moments, tenue & liste de mariage",
              "Carte interactive du lieu + itinéraire",
              "RSVP en direct avec choix du plat",
            ],
          },
          {
            name: "Suite Botanical Arch",
            nameSub: "Premium Storybook Suite",
            price: "$19",
            unit: "tarif unique · sceau premium",
            highlight: true,
            badge: "PLUS POPULAIRE",
            ctaLabel: "Personnaliser Botanical Arch",
            ctaHref: "/invitations/create?template=botanical-arch",
            features: [
              "Enveloppe 3D cachetée à la cire dorée",
              "Pétales flottants et blason botanique",
              "Programme, tenue, registre & Notre Histoire",
              "Liens partageables + suivi RSVP & menu",
            ],
          },
        ]
      : [
          {
            name: "Cotton Keepsake Card",
            nameSub: "Carte en Coton",
            price: "$4.99",
            unit: "per card · shipping included",
            highlight: false,
            ctaLabel: "Choose a card",
            ctaHref: "/",
            features: [
              "350gsm archival cotton paper",
              "Bilingual English & French letterpress print",
              "Matching colored envelope + gold wax seal",
              "Tracked USPS / international courier dispatch",
            ],
          },
          {
            name: "Animated Heritage Invite",
            nameSub: "Invitation Classique Animée",
            price: "$14",
            unit: "one-time · unlimited guests",
            highlight: false,
            ctaLabel: "Explore $14 invites",
            ctaHref: "/invitations",
            features: [
              "French Gatefold or Velvet Curtain animation",
              "Schedule of Events, Dress Code & Registry",
              "Interactive venue map + Directions pin",
              "Live guest RSVP with entrée selection",
            ],
          },
          {
            name: "Botanical Arch Suite",
            nameSub: "Suite Premium",
            price: "$19",
            unit: "one-time · premium seal",
            highlight: true,
            badge: "MOST LOVED",
            ctaLabel: "Customize Botanical Arch",
            ctaHref: "/invitations/create?template=botanical-arch",
            features: [
              "3D Wax-Sealed Envelope opening animation",
              "Floating botanical petals & crest emblem",
              "Schedule, Dress Code, Registry & Our Story",
              "Unlimited shares + live RSVP & entrée tracker",
            ],
          },
        ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
          {t.pricing.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-[#1B2A4A] sm:text-5xl">
          {t.pricing.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5A6475] sm:text-base">
          {t.pricing.subtitle}
        </p>
        <GoldZigzag className="mx-auto mt-6 max-w-md" />
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col justify-between rounded-3xl border p-7 transition ${
              plan.highlight
                ? "border-[#B8935A] bg-[#1B2A4A] text-white shadow-xl"
                : "border-[#E5E0D8] bg-white text-[#1B2A4A] shadow-xs"
            }`}
          >
            {plan.badge && (
              <span className="absolute -top-3 right-6 inline-flex items-center gap-1 rounded-full bg-[#B8935A] px-3 py-1 text-[10px] font-bold tracking-wider text-[#1B2A4A] shadow">
                <Sparkles className="h-3 w-3" />
                {plan.badge}
              </span>
            )}

            <div>
              <p
                className={`text-xs font-medium ${
                  plan.highlight ? "text-[#E5CFA4]" : "text-[#7C6239]"
                }`}
              >
                {plan.nameSub}
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold">
                {plan.name}
              </h2>

              <div className="mt-5 flex items-baseline gap-2">
                <span className="font-serif text-4xl font-bold">
                  {plan.price}
                </span>
                <span
                  className={`text-xs ${
                    plan.highlight ? "text-slate-300" : "text-[#5A6475]"
                  }`}
                >
                  {plan.unit}
                </span>
              </div>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        plan.highlight ? "text-[#E5CFA4]" : "text-[#7C6239]"
                      }`}
                    />
                    <span
                      className={
                        plan.highlight ? "text-slate-100" : "text-[#424C5C]"
                      }
                    >
                      {feat}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={plan.ctaHref}
              className={`mt-8 block w-full rounded-full py-3 text-center text-sm font-semibold transition ${
                plan.highlight
                  ? "bg-[#B8935A] text-[#1B2A4A] hover:bg-[#D4B47C]"
                  : "bg-[#1B2A4A] text-white hover:bg-[#121D34]"
              }`}
            >
              {plan.ctaLabel}
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-12 rounded-2xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 text-center">
        <p className="font-serif text-xl font-semibold text-[#1B2A4A]">
          {lang === "fr"
            ? "Option supérieure : Papier Vergé Artisanal ($7.99 au total)"
            : "Optional Upgrade: Handmade Deckle Stock (+$3.00 · $7.99 total)"}
        </p>
        <p className="mt-1 text-xs text-[#5A6475]">
          {lang === "fr"
            ? "Disponible sur chaque carte physique pour une texture artisanale à bords frangés."
            : "Available on every physical greeting card for heirloom deckle-edge texture. Standard 350gsm cotton cards are $4.99."}
        </p>
      </div>
    </div>
  );
}
