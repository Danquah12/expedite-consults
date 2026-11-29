import { NextResponse } from "next/server";
import { parseRecipientList, sendEmailBatch } from "@/lib/email-engine";
import { GREETING_CARDS } from "@/lib/seed";
import { getInvitationBySlug } from "@/lib/storage";
import type { EmailRecipient } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      kind?: "card" | "invitation";
      cardId?: string;
      invitationSlug?: string;
      subject?: string;
      message?: string;
      senderName?: string;
      paperStock?: string;
      envelopeColor?: string;
      trackingCode?: string;
      recipients?: string | EmailRecipient[];
      baseUrl?: string;
    };

    const kind = body.kind === "invitation" ? "invitation" : "card";
    const parsedRecipients = parseRecipientList(body.recipients ?? "");

    if (parsedRecipients.length === 0) {
      return NextResponse.json(
        {
          error:
            "Please enter at least one valid recipient email address (e.g. clara@example.com).",
        },
        { status: 400 }
      );
    }

    const reqOrigin = new URL(request.url).origin;

    if (kind === "invitation") {
      if (!body.invitationSlug?.trim()) {
        return NextResponse.json(
          { error: "Please select a published invitation to email." },
          { status: 400 }
        );
      }

      const invitation = await getInvitationBySlug(body.invitationSlug.trim());
      if (!invitation) {
        return NextResponse.json(
          { error: "Selected invitation was not found." },
          { status: 404 }
        );
      }

      const result = await sendEmailBatch({
        kind: "invitation",
        invitation,
        subject: body.subject,
        message: body.message,
        senderName: body.senderName,
        recipients: parsedRecipients,
        baseUrl: body.baseUrl || reqOrigin,
      });

      return NextResponse.json({
        ok: true,
        ...result,
      });
    }

    const card =
      GREETING_CARDS.find((c) => c.id === body.cardId) || GREETING_CARDS[0];

    const result = await sendEmailBatch({
      kind: "card",
      card,
      subject: body.subject,
      message: body.message || card.defaultMessageEn,
      senderName: body.senderName || "ConnectLn Keepsake",
      paperStock: body.paperStock || "350gsm Cotton",
      envelopeColor: body.envelopeColor || "Cotton Ivory",
      trackingCode: body.trackingCode,
      recipients: parsedRecipients,
      baseUrl: body.baseUrl || reqOrigin,
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to send email campaign.",
      },
      { status: 500 }
    );
  }
}
