"use client";

import React, { createContext, useContext, useState } from "react";
import type { Lang } from "@/lib/types";

interface Dictionary {
  nav: {
    cards: string;
    invitations: string;
    howItWorks: string;
    pricing: string;
    trackOrder: string;
    sendShare: string;
    sendCard: string;
  };
  home: {
    tagline: string;
    subTagline: string;
    occasionsTitle: string;
    allOccasions: string;
    clearFilter: string;
    lovedThisWeek: string;
    lovedEyebrow: string;
    lovedSubtitle: string;
    cardFrom: string;
    popular: string;
    personalize: string;
    exploreInvitesTitle: string;
    exploreInvitesDesc: string;
    exploreInvitesCta: string;
    animatedBadge: string;
  };
  invitationsPage: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    forEveryOccasion: string;
    allOccasions: string;
    featuredDesigns: string;
    allTemplates: string;
    showFeatured: string;
    opensLabel: string;
    previewBtn: string;
    useBtn: string;
    customBuildCta: string;
    liveExampleEyebrow: string;
    liveExampleTitle: string;
    liveExampleDesc: string;
    openLiveInvite: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  trackOrder: {
    eyebrow: string;
    title: string;
    subtitle: string;
    placeholder: string;
    searchBtn: string;
    sampleHint: string;
  };
  footer: {
    tagline: string;
    craftNote: string;
    copyright: string;
  };
}

const DICTIONARIES: Record<Lang, Dictionary> = {
  en: {
    nav: {
      cards: "Cards",
      invitations: "Invitations",
      howItWorks: "How it works",
      pricing: "Pricing",
      trackOrder: "Track order",
      sendShare: "Send & Share",
      sendCard: "Send a card",
    },
    home: {
      tagline:
        "From Thanksgiving and Christmas to weddings and milestone birthdays: send fine letterpress cards and animated invitations crafted to keep.",
      subTagline:
        "Heirloom stationery printed on 350gsm cotton stock & mailed across the US, UK, Canada & Europe",
      occasionsTitle: "Browse by occasion",
      allOccasions: "All occasions",
      clearFilter: "Show all cards",
      lovedThisWeek: "Loved this week",
      lovedEyebrow: "CURATED LETTERPRESS",
      lovedSubtitle: "Hand-illustrated keepsakes printed on 350gsm archival cotton paper",
      cardFrom: "Card from",
      popular: "Popular",
      personalize: "Personalize",
      exploreInvitesTitle: "Planning a wedding, bridal shower, or holiday soirée?",
      exploreInvitesDesc:
        "Discover animated digital invitations with wax-sealed envelopes, estate double doors, velvet curtains, schedule timelines, and live entrée RSVPs.",
      exploreInvitesCta: "Explore animated invitations",
      animatedBadge: "Animated Digital Invites",
    },
    invitationsPage: {
      heroEyebrow: "DIGITAL KEEPSAKE INVITATIONS",
      heroTitle: "Unfold your celebration like fine bespoke stationery.",
      heroSubtitle:
        "Every invitation opens with tactile theatre—wax-sealed envelopes, carved estate doors, or emerald velvet curtains—paired with ceremony schedules, dress code, registry, and live RSVPs.",
      forEveryOccasion: "For every occasion",
      allOccasions: "All",
      featuredDesigns: "Featured designs",
      allTemplates: "All templates",
      showFeatured: "Featured only",
      opensLabel: "Opens",
      previewBtn: "Preview",
      useBtn: "Use",
      customBuildCta: "Customize an invitation",
      liveExampleEyebrow: "LIVE SHAREABLE EXAMPLE",
      liveExampleTitle: "Clara & Liam · Central Park Conservatory Storybook",
      liveExampleDesc:
        "Experience the full public link guests receive by text or email, complete with schedule of events, dress code, and live entrée RSVPs.",
      openLiveInvite: "Open live invite",
    },
    howItWorks: {
      eyebrow: "CRAFTSMANSHIP & STATIONERY",
      title: "How ConnectLn Keepsake works",
      subtitle:
        "Whether it is a 350gsm cotton letterpress card mailed in a wax-sealed envelope or an animated wedding suite shared online, every detail feels timeless.",
    },
    pricing: {
      eyebrow: "SIMPLE & TRANSPARENT PRICING",
      title: "Transparent, heirloom pricing",
      subtitle:
        "No hidden print fees. Every physical card includes a matching envelope, gold wax seal, and tracked USPS / international courier dispatch.",
    },
    trackOrder: {
      eyebrow: "US & INTERNATIONAL DISPATCH TRACKER",
      title: "Track your card order",
      subtitle:
        "Enter your ConnectLn Keepsake tracking code (e.g. CLN-2026-101) or recipient phone number to follow your card from our press to their doorstep.",
      placeholder: "Enter tracking ID (CLN-2026-101) or phone number...",
      searchBtn: "Track order",
      sampleHint: "Try sample order:",
    },
    footer: {
      tagline:
        "Fine letterpress greeting cards & animated digital invitations crafted in English and French for celebrations across the USA, UK, Canada & Europe.",
      craftNote: "Printed on 350gsm cotton & deckle-edge stock · Delivered worldwide",
      copyright: "© 2026 ConnectLn Keepsake · keepsake.connectln.app",
    },
  },
  fr: {
    nav: {
      cards: "Cartes",
      invitations: "Invitations",
      howItWorks: "Fonctionnement",
      pricing: "Tarifs",
      trackOrder: "Suivre un envoi",
      sendShare: "Envoi & Partage",
      sendCard: "Envoyer une carte",
    },
    home: {
      tagline:
        "D'Action de Grâce et Noël aux mariages et grands anniversaires : offrez des cartes typographiques et invitations animées conçues pour durer.",
      subTagline:
        "Papeterie d'art imprimée sur coton 350gsm et expédiée aux États-Unis, au Canada et en Europe",
      occasionsTitle: "Parcourir par occasion",
      allOccasions: "Toutes les occasions",
      clearFilter: "Voir toutes les cartes",
      lovedThisWeek: "Coups de cœur de la semaine",
      lovedEyebrow: "SÉLECTION TYPOGRAPHIQUE",
      lovedSubtitle: "Cartes illustrées à la main sur papier coton d'archive 350gsm",
      cardFrom: "À partir de",
      popular: "Populaire",
      personalize: "Personnaliser",
      exploreInvitesTitle: "Vous préparez un mariage, un dîner ou une soirée de gala ?",
      exploreInvitesDesc:
        "Découvrez nos invitations numériques animées avec enveloppe cachetée à la cire, portes de manoir, rideaux de velours et RSVP en direct.",
      exploreInvitesCta: "Explorer les invitations animées",
      animatedBadge: "Invitations Numériques Animées",
    },
    invitationsPage: {
      heroEyebrow: "INVITATIONS NUMÉRIQUES DE COLLECTION",
      heroTitle: "Dévoilez votre réception telle une papeterie sur mesure.",
      heroSubtitle:
        "Chaque invitation s'ouvre avec élégance—enveloppe scellée à la cire, portes de manoir ou rideaux de velours—avec programme, tenue et RSVP.",
      forEveryOccasion: "Pour chaque occasion",
      allOccasions: "Toutes",
      featuredDesigns: "Modèles en vedette",
      allTemplates: "Tous les modèles",
      showFeatured: "En vedette",
      opensLabel: "Ouverture",
      previewBtn: "Aperçu",
      useBtn: "Choisir",
      customBuildCta: "Créer une invitation",
      liveExampleEyebrow: "EXEMPLE PARTAGEABLE EN DIRECT",
      liveExampleTitle: "Clara & Liam · Réception à Central Park",
      liveExampleDesc:
        "Découvrez le lien complet reçu par vos invités avec le programme de la journée, le code vestimentaire et le choix du plat.",
      openLiveInvite: "Ouvrir l'invitation",
    },
    howItWorks: {
      eyebrow: "SAVOIR-FAIRE & PAPETERIE",
      title: "Comment fonctionne ConnectLn Keepsake",
      subtitle:
        "Qu'il s'agisse d'une carte en coton expédiée par la poste ou d'une invitation animée partagée en ligne, chaque détail célèbre l'élégance.",
    },
    pricing: {
      eyebrow: "TARIFS CLAIRS ET TRANSPARENTS",
      title: "Des tarifs simples sans frais cachés",
      subtitle:
        "Chaque carte physique inclut son enveloppe assortie, son sceau de cire doré et un envoi suivi aux États-Unis, au Canada et en Europe.",
    },
    trackOrder: {
      eyebrow: "SUIVI D'EXPÉDITION",
      title: "Suivre votre commande",
      subtitle:
        "Saisissez votre code ConnectLn Keepsake (ex. CLN-2026-101) ou le numéro du destinataire pour suivre votre carte jusqu'à sa porte.",
      placeholder: "Code de suivi (CLN-2026-101) ou téléphone...",
      searchBtn: "Rechercher",
      sampleHint: "Essayer la commande exemple :",
    },
    footer: {
      tagline:
        "Cartes de vœux en coton et invitations numériques animées en anglais et en français pour vos plus belles réceptions.",
      craftNote: "Imprimé sur coton 350gsm et papier vergé · Livraison internationale",
      copyright: "© 2026 ConnectLn Keepsake · keepsake.connectln.app",
    },
  },
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: Dictionary;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  const toggleLang = () => {
    setLang((prev) => (prev === "en" ? "fr" : "en"));
  };

  return (
    <LanguageContext.Provider
      value={{ lang, setLang, toggleLang, t: DICTIONARIES[lang] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return ctx;
}
