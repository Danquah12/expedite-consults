"use client";

import React from "react";
import Link from "next/link";
import { GoldZigzag } from "./GoldZigzag";
import { KeepsakeLogo } from "./KeepsakeLogo";
import { useLanguage } from "./LanguageProvider";

export function Footer() {
  const { lang, t } = useLanguage();

  return (
    <footer className="mt-16 border-t border-[#E5E0D8] bg-[#F3F1EC]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <GoldZigzag className="mb-8 opacity-85" />

        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <KeepsakeLogo compact />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5A6475]">
              {t.footer.tagline}
            </p>
            <p className="mt-2 text-xs font-medium text-[#7C6239]">
              {t.footer.craftNote}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7C6239]">
                {lang === "en" ? "Studio" : "Atelier"}
              </p>
              <ul className="space-y-1.5 text-[#5A6475]">
                <li>
                  <Link href="/" className="hover:text-[#1B2A4A]">
                    {t.nav.cards}
                  </Link>
                </li>
                <li>
                  <Link href="/invitations" className="hover:text-[#1B2A4A]">
                    {t.nav.invitations}
                  </Link>
                </li>
                <li>
                  <Link href="/how-it-works" className="hover:text-[#1B2A4A]">
                    {t.nav.howItWorks}
                  </Link>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#7C6239]">
                {lang === "en" ? "Care" : "Service Client"}
              </p>
              <ul className="space-y-1.5 text-[#5A6475]">
                <li>
                  <Link href="/pricing" className="hover:text-[#1B2A4A]">
                    {t.nav.pricing}
                  </Link>
                </li>
                <li>
                  <Link href="/track-order" className="hover:text-[#1B2A4A]">
                    {t.nav.trackOrder}
                  </Link>
                </li>
                <li>
                  <Link href="/invite/clara-liam-2027" className="hover:text-[#1B2A4A]">
                    {lang === "en" ? "Sample Invite" : "Invitation Exemple"}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5E0D8] bg-white p-4">
            <p className="font-serif text-base font-semibold text-[#1B2A4A]">
              ConnectLn Keepsake Studio · US, UK, Canada &amp; Europe
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#5A6475]">
              742 Valencia Street, San Francisco, CA 94110 · keepsake.connectln.app
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F3F1EC] px-2.5 py-1 text-[11px] font-medium text-[#5A6475]">
                350gsm Cotton
              </span>
              <span className="rounded-full bg-[#F3F1EC] px-2.5 py-1 text-[11px] font-medium text-[#5A6475]">
                Gold Wax Seal
              </span>
              <span className="rounded-full bg-[#F3F1EC] px-2.5 py-1 text-[11px] font-medium text-[#5A6475]">
                Bilingual EN/FR
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-[#E5E0D8] pt-5 text-center text-xs text-[#6E7787]">
          {t.footer.copyright}
        </div>
      </div>
    </footer>
  );
}
