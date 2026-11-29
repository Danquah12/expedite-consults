import { NextResponse } from "next/server";
import { addRsvpToInvitation } from "@/lib/storage";
import { ENTREE_OPTIONS } from "@/lib/seed";
import type { EntreePreference, InvitationRsvp } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const body = (await request.json()) as {
      guestName?: string;
      phone?: string;
      guestsCount?: number;
      attending?: "yes" | "maybe" | "no";
      entreePreference?: EntreePreference;
      note?: string;
    };

    if (!body.guestName?.trim()) {
      return NextResponse.json(
        { error: "Guest name is required." },
        { status: 400 }
      );
    }

    const attending: "yes" | "maybe" | "no" =
      body.attending === "no" || body.attending === "maybe"
        ? body.attending
        : "yes";

    const validEntree =
      attending !== "no" &&
      body.entreePreference &&
      ENTREE_OPTIONS.includes(body.entreePreference)
        ? body.entreePreference
        : undefined;

    const rsvp: InvitationRsvp = {
      id: `rsvp-${Date.now()}`,
      guestName: body.guestName.trim(),
      phone: body.phone?.trim() || "",
      guestsCount: Math.max(1, Math.min(12, Number(body.guestsCount) || 1)),
      attending,
      ...(validEntree ? { entreePreference: validEntree } : {}),
      note: body.note?.trim() || "",
      createdAt: new Date().toISOString(),
    };

    const updated = await addRsvpToInvitation(slug, rsvp);
    if (!updated) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ rsvp, invitation: updated }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit RSVP." },
      { status: 500 }
    );
  }
}
