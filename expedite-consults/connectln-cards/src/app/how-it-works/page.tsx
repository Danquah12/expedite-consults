"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Mail, Palette, Send, Sparkles, Truck, Users } from "lucide-react";
import { GoldZigzag } from "@/components/GoldZigzag";
import { useLanguage } from "@/components/LanguageProvider";

export default function HowItWorksPage() {
  const { lang, t } = useLanguage();

  const cardSteps =
    lang === "fr"
      ? [
          {
            step: "01",
            icon: Palette,
            title: "Choisissez une illustration d'archive",
            desc: "Sélectionnez parmi Moisson Dorée, Houx & Sapin de Noël, Champagne de Minuit, Lettre & Cire Carmin et 8 autres créations.",
          },
          {
            step: "02",
            icon: Mail,
            title: "Rédigez en anglais ou en français",
            desc: "Utilisez nos vœux bilingues ou composez votre message, choisissez le coton 350gsm ou papier vergé et la couleur de l'enveloppe.",
          },
          {
            step: "03",
            icon: Truck,
            title: "Scellé à la cire et expédié",
            desc: "Nous imprimons, apposons un sceau de cire doré à la main et expédiions par courrier suivi aux États-Unis, au Canada et en Europe.",
          },
        ]
      : [
          {
            step: "01",
            icon: Palette,
            title: "Pick an heirloom letterpress design",
            desc: "Choose from Golden Harvest, Holly & Pine Noel, Midnight Champagne, Crimson Wax Valentine, and 8 more hand-illustrated keepsake cards.",
          },
          {
            step: "02",
            icon: Mail,
            title: "Write in English or French",
            desc: "Use curated EN/FR presets or compose your own heartfelt note, select 350gsm Cotton or Handmade Stock, and choose your envelope shade.",
          },
          {
            step: "03",
            icon: Truck,
            title: "Wax-sealed & mailed worldwide",
            desc: "We print, hand-seal with gold wax, and dispatch via tracked USPS Priority / international courier across the US, UK, Canada & Europe.",
          },
        ];

  const inviteSteps =
    lang === "fr"
      ? [
          {
            step: "01",
            icon: Sparkles,
            title: "Choisissez une ouverture animée",
            desc: "Optez pour l'Enveloppe Scellée, les Volets Classiques ou le Rideau de Velours adapté à votre mariage, dîner ou gala.",
          },
          {
            step: "02",
            icon: Send,
            title: "Ajoutez programme, tenue & carte",
            desc: "Personnalisez l'en-tête formel, les horaires de la réception, le code vestimentaire, la liste de cadeaux et votre histoire.",
          },
          {
            step: "03",
            icon: Users,
            title: "Partagez et suivez les RSVP",
            desc: "Partagez votre lien /invite unique. Vos invités brisent le sceau pour découvrir l'invitation et choisir leur plat en direct.",
          },
        ]
      : [
          {
            step: "01",
            icon: Sparkles,
            title: "Choose an opening animation",
            desc: "Select a Sealed Envelope, French Gatefold, or Emerald Velvet Curtain suite tailored to your wedding, bridal shower, or soirée.",
          },
          {
            step: "02",
            icon: Send,
            title: "Add schedule, dress code & venue",
            desc: "Personalize formal invitation phrasing, ceremony & cocktail hour timings, attire & registry notes, and venue map in minutes.",
          },
          {
            step: "03",
            icon: Users,
            title: "Share online & collect entrée RSVPs",
            desc: "Publish your unique /invite link. Guests tap the seal to unfold the card and submit party counts and entrée selections live.",
          },
        ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
          {t.howItWorks.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-[#1B2A4A] sm:text-5xl">
          {t.howItWorks.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#5A6475] sm:text-base">
          {t.howItWorks.subtitle}
        </p>
        <GoldZigzag className="mx-auto mt-6 max-w-md" />
      </div>

      {/* Physical Greeting Cards Flow */}
      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#B8935A]">
              {lang === "fr" ? "PARCOURS 1 · IMPRIMÉ & EXPÉDIÉ" : "PATH 1 · PRINTED & MAILED"}
            </span>
            <h2 className="font-serif text-2xl font-semibold text-[#1B2A4A] sm:text-3xl">
              {lang === "fr" ? "Cartes Physiques de Collection" : "Physical Letterpress Cards"}
            </h2>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1B2A4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#121D34]"
          >
            {lang === "fr" ? "Parcourir les cartes" : "Browse cards"} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {cardSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl border border-[#E5E0D8] bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3F1EC] text-[#1B2A4A]">
                    <Icon className="h-5 w-5 text-[#B8935A]" />
                  </div>
                  <span className="font-serif text-2xl font-bold text-[#D8D0C5]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-[#1B2A4A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A6475]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Animated Digital Invitations Flow */}
      <section className="mt-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#B8935A]">
              {lang === "fr" ? "PARCOURS 2 · INVITATION NUMÉRIQUE" : "PATH 2 · INSTANT SHAREABLE STORYBOOK"}
            </span>
            <h2 className="font-serif text-2xl font-semibold text-[#1B2A4A] sm:text-3xl">
              {lang === "fr" ? "Invitations Numériques Animées" : "Animated Digital Invitations"}
            </h2>
          </div>
          <Link
            href="/invitations"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1B2A4A] bg-white px-4 py-2 text-xs font-semibold text-[#1B2A4A] hover:bg-[#EFECE6]"
          >
            {lang === "fr" ? "Voir les modèles" : "Preview templates"} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {inviteSteps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-[#1B2A4A]">
                    <Icon className="h-5 w-5 text-[#B8935A]" />
                  </div>
                  <span className="font-serif text-2xl font-bold text-[#B8935A]/45">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-xl font-semibold text-[#1B2A4A]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A6475]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
