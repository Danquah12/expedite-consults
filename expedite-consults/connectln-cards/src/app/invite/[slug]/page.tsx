import type { Metadata } from "next";
import React from "react";
import { notFound } from "next/navigation";
import { getEffectivePublicBaseUrl, getInvitationBySlug } from "@/lib/storage";
import { INVITATION_TEMPLATES } from "@/lib/seed";
import { PublicInviteClient } from "@/components/PublicInviteClient";

export const dynamic = "force-dynamic";

function resolveInvitationOgSlug(occasion?: string): string {
  const key = (occasion || "").toLowerCase();
  if (key.includes("thanksgiving")) return "thanksgiving";
  if (key.includes("christmas")) return "christmas";
  if (key.includes("new year")) return "new-year";
  if (key.includes("birthday")) return "birthday";
  if (key.includes("baby")) return "new-baby";
  if (key.includes("anniversary")) return "anniversary";
  if (key.includes("housewarming")) return "housewarming";
  if (key.includes("mother")) return "mothers-day";
  if (key.includes("father")) return "fathers-day";
  if (key.includes("easter")) return "easter";
  if (key.includes("valentine")) return "valentine";
  return "wedding";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const invitation = await getInvitationBySlug(slug);
  if (!invitation) {
    return {
      title: "Invitation Not Found · ConnectLn Keepsake",
    };
  }

  const template =
    INVITATION_TEMPLATES.find((t) => t.id === invitation.templateId) ||
    INVITATION_TEMPLATES[0];
  const publicBaseUrl = await getEffectivePublicBaseUrl();
  const ogArtworkKey = resolveInvitationOgSlug(
    invitation.occasion || template.occasion
  );
  const ogImageUrl = `${publicBaseUrl}/cards/og/${ogArtworkKey}.jpg`;
  const canonicalUrl = `${publicBaseUrl}/invite/${invitation.slug}`;
  const hosts = invitation.host2Name
    ? `${invitation.host1Name} & ${invitation.host2Name}`
    : invitation.host1Name;
  const title = `${invitation.headline || template.name} — ${hosts}`;
  const description = `${invitation.occasion} · ${invitation.eventDate} · ${invitation.venueName} — Tap to open & RSVP.`;

  return {
    metadataBase: new URL(publicBaseUrl),
    title,
    description: description.slice(0, 160),
    openGraph: {
      type: "website",
      url: canonicalUrl,
      siteName: "ConnectLn Keepsake",
      title,
      description: description.slice(0, 160),
      images: [
        {
          url: ogImageUrl,
          secureUrl: ogImageUrl,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description.slice(0, 160),
      images: [ogImageUrl],
    },
  };
}

export default async function PublicInvitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const invitation = await getInvitationBySlug(slug);

  if (!invitation) {
    notFound();
  }

  const template =
    INVITATION_TEMPLATES.find((t) => t.id === invitation.templateId) ||
    INVITATION_TEMPLATES[0];

  return <PublicInviteClient invitation={invitation} template={template} />;
}
