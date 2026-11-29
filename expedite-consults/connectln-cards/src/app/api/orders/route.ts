import { NextResponse } from "next/server";
import { parseRecipientList, sendEmailBatch } from "@/lib/email-engine";
import { addOrder, findOrdersByQuery, getOrders } from "@/lib/storage";
import { GREETING_CARDS } from "@/lib/seed";
import type {
  CardOrder,
  DeliveryMode,
  EmailCampaign,
  EmailDeliveryLog,
  EmailRecipient,
  Lang,
} from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim();

  if (query) {
    const matches = await findOrdersByQuery(query);
    return NextResponse.json({ orders: matches });
  }

  const allOrders = await getOrders();
  return NextResponse.json({ orders: allOrders });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      cardId?: string;
      deliveryMode?: DeliveryMode;
      recipientEmails?: string | EmailRecipient[];
      recipientName?: string;
      recipientPhone?: string;
      addressLine1?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      senderName?: string;
      message?: string;
      messageLang?: Lang;
      envelopeColor?: CardOrder["envelopeColor"];
      paperStock?: CardOrder["paperStock"];
    };

    const deliveryMode: DeliveryMode =
      body.deliveryMode === "digital" || body.deliveryMode === "both"
        ? body.deliveryMode
        : body.recipientEmails && parseRecipientList(body.recipientEmails).length > 0
          ? "both"
          : "physical";

    const parsedEmails = parseRecipientList(body.recipientEmails ?? "");
    const needsPhysical =
      deliveryMode === "physical" || deliveryMode === "both";
    const needsEmail = deliveryMode === "digital" || deliveryMode === "both";

    if (!body.cardId || !body.senderName?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "Please select a card and provide sender name and message." },
        { status: 400 }
      );
    }

    if (needsEmail && parsedEmails.length === 0) {
      return NextResponse.json(
        {
          error:
            "Please enter at least one valid recipient email address for email delivery.",
        },
        { status: 400 }
      );
    }

    if (
      needsPhysical &&
      (!body.recipientName?.trim() ||
        !body.recipientPhone?.trim() ||
        !body.addressLine1?.trim() ||
        !body.city?.trim() ||
        !body.postalCode?.trim())
    ) {
      return NextResponse.json(
        { error: "Please complete all required physical shipping fields." },
        { status: 400 }
      );
    }

    const card = GREETING_CARDS.find((c) => c.id === body.cardId);
    if (!card) {
      return NextResponse.json(
        { error: "Selected greeting card was not found." },
        { status: 404 }
      );
    }

    const existing = await getOrders();
    const orderNumber = 102 + existing.length;
    const orderId = `CLN-2026-${orderNumber}`;
    const paperExtra = body.paperStock === "Handmade Stock" ? 3 : 0;
    const totalAmount = needsPhysical
      ? Number((card.price + paperExtra).toFixed(2))
      : 0;

    const now = new Date();
    const deliveryDate = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
    const formattedDelivery = deliveryDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const formattedNow = now.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const paperStock = body.paperStock || "350gsm Cotton";
    const envelopeColor = body.envelopeColor || "Cotton Ivory";

    let emailCampaign: EmailCampaign | undefined;
    let emailLogs: EmailDeliveryLog[] = [];

    if (parsedEmails.length > 0 && (deliveryMode === "digital" || deliveryMode === "both")) {
      const reqOrigin = new URL(request.url).origin;
      const emailResult = await sendEmailBatch({
        kind: "card",
        card,
        message: body.message.trim(),
        senderName: body.senderName.trim(),
        paperStock,
        envelopeColor,
        trackingCode: needsPhysical ? orderId : undefined,
        recipients: parsedEmails,
        baseUrl: reqOrigin,
      });
      emailCampaign = emailResult.campaign;
      emailLogs = emailResult.logs;
    }

    const primaryRecipientLabel =
      body.recipientName?.trim() ||
      parsedEmails[0]?.name ||
      parsedEmails[0]?.email ||
      "Recipients";

    const newOrder: CardOrder = {
      id: orderId,
      cardId: card.id,
      cardTitle: card.titleEn,
      cardTitleFr: card.titleFr,
      recipientName: primaryRecipientLabel,
      recipientPhone: body.recipientPhone?.trim() || "",
      addressLine1:
        body.addressLine1?.trim() || "Digital Email Delivery (All Recipients)",
      city: body.city?.trim() || "Digital",
      state: body.state?.trim() || "Online",
      postalCode: body.postalCode?.trim() || "00000",
      senderName: body.senderName.trim(),
      message: body.message.trim(),
      messageLang: body.messageLang === "fr" ? "fr" : "en",
      envelopeColor,
      paperStock,
      deliveryMode,
      ...(parsedEmails.length > 0 ? { recipientEmails: parsedEmails } : {}),
      ...(emailCampaign ? { emailCampaignId: emailCampaign.id } : {}),
      amount: totalAmount,
      status: needsPhysical ? "Placed" : "Delivered",
      createdAt: now.toISOString(),
      estimatedDelivery: needsPhysical ? formattedDelivery : "Instant Email",
      trackingEvents: needsPhysical
        ? [
            {
              status: "Placed",
              title: "Order received at San Francisco studio",
              location: "San Francisco, CA",
              timestamp: formattedNow,
              completed: true,
            },
            {
              status: "Calligraphed",
              title: `Printing & hand-finishing on ${paperStock}`,
              location: "Mission District Press",
              timestamp: "Scheduled today",
              completed: false,
            },
            {
              status: "Wax Sealed",
              title: `${envelopeColor} envelope wax-sealing`,
              location: "San Francisco Studio",
              timestamp: "Pending",
              completed: false,
            },
            {
              status: "Dispatched",
              title: "Handover to USPS Priority Express",
              location: "Bay Area Distribution Hub",
              timestamp: "Pending",
              completed: false,
            },
            {
              status: "Delivered",
              title: `Doorstep delivery to ${body.city?.trim() || "Recipient"}`,
              location: `${body.city?.trim() || ""}, ${body.state?.trim() || "CA"}`,
              timestamp: `Est. ${formattedDelivery}`,
              completed: false,
            },
          ]
        : [
            {
              status: "Placed",
              title: `Digital edition prepared for ${parsedEmails.length} recipient(s)`,
              location: "ConnectLn Email Studio",
              timestamp: formattedNow,
              completed: true,
            },
            {
              status: "Delivered",
              title: `Dispatched ${emailCampaign?.sentCount ?? parsedEmails.length} card email(s) via ${emailCampaign?.provider.toUpperCase() || "EMAIL"}`,
              location: "Inbox Delivery",
              timestamp: formattedNow,
              completed: true,
            },
          ],
    };

    const saved = await addOrder(newOrder);
    return NextResponse.json(
      {
        order: saved,
        ...(emailCampaign ? { emailCampaign, emailLogs } : {}),
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to process card order.",
      },
      { status: 500 }
    );
  }
}
