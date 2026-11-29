import { NextResponse } from "next/server";
import { createInvitation, getInvitations } from "@/lib/storage";
import { INVITATION_TEMPLATES } from "@/lib/seed";
import type { DigitalInvitation, Lang } from "@/lib/types";

export async function GET() {
  const invitations = await getInvitations();
  return NextResponse.json({ invitations });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      templateId?: string;
      occasion?: string;
      invitationHeader?: string;
      host1Name?: string;
      host2Name?: string;
      eventSubtitle?: string;
      headline?: string;
      eventDate?: string;
      eventTime?: string;
      scheduleLine?: string;
      dressCode?: string;
      registryNote?: string;
      venueName?: string;
      venueAddress?: string;
      storyQuote?: string;
      language?: Lang;
      customSlug?: string;
    };

    if (
      !body.templateId ||
      !body.host1Name?.trim() ||
      !body.eventDate?.trim() ||
      !body.venueName?.trim()
    ) {
      return NextResponse.json(
        { error: "Please fill in template, host name, event date, and venue." },
        { status: 400 }
      );
    }

    const template = INVITATION_TEMPLATES.find((t) => t.id === body.templateId);
    if (!template) {
      return NextResponse.json(
        { error: "Template not found." },
        { status: 404 }
      );
    }

    const baseSlug =
      body.customSlug?.trim() ||
      [body.host1Name, body.host2Name, new Date().getFullYear()]
        .filter(Boolean)
        .join("-")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const invitation: DigitalInvitation = {
      slug: baseSlug,
      templateId: template.id,
      occasion: body.occasion?.trim() || template.occasion,
      invitationHeader:
        body.invitationHeader?.trim() ||
        template.defaultContent.invitationHeader,
      host1Name: body.host1Name.trim(),
      host2Name: body.host2Name?.trim() || "",
      eventSubtitle:
        body.eventSubtitle?.trim() || template.defaultContent.eventSubtitle,
      headline: body.headline?.trim() || template.defaultContent.headline,
      eventDate: body.eventDate.trim(),
      eventTime: body.eventTime?.trim() || template.defaultContent.eventTime,
      scheduleLine:
        body.scheduleLine?.trim() || template.defaultContent.scheduleLine,
      dressCode: body.dressCode?.trim() || template.defaultContent.dressCode,
      registryNote:
        body.registryNote?.trim() || template.defaultContent.registryNote,
      venueName: body.venueName.trim(),
      venueAddress: body.venueAddress?.trim() || "New York, NY",
      storyQuote: body.storyQuote?.trim() || template.defaultContent.storyQuote,
      language: body.language === "fr" ? "fr" : "en",
      rsvps: [],
      createdAt: new Date().toISOString(),
    };

    const saved = await createInvitation(invitation);
    return NextResponse.json(
      { invitation: saved, url: `/invite/${saved.slug}` },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to create digital invitation." },
      { status: 500 }
    );
  }
}
