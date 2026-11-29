"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FlipHorizontal,
  Mail,
  MapPin,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";
import { parseRecipientList } from "@/lib/recipient-parser";
import type {
  CardOrder,
  DeliveryMode,
  EmailCampaign,
  EmailDeliveryLog,
  EmailRecipient,
  GreetingCard,
  Lang,
} from "@/lib/types";
import { CardArtwork } from "./CardArtwork";
import { useLanguage } from "./LanguageProvider";
import MultiChannelShareBar from "./MultiChannelShareBar";

const ENVELOPE_SWATCHES: {
  name: CardOrder["envelopeColor"];
  hex: string;
}[] = [
  { name: "Cotton Ivory", hex: "#EFECE6" },
  { name: "Midnight Navy", hex: "#1B2A4A" },
  { name: "Sage Eucalyptus", hex: "#355E4B" },
  { name: "Blush Linen", hex: "#EBD5D2" },
];

export function CardPersonalizerClient({ card }: { card: GreetingCard }) {
  const { lang } = useLanguage();
  const [side, setSide] = useState<"front" | "inside">("front");
  const [messageLang, setMessageLang] = useState<Lang>(lang);
  const [message, setMessage] = useState<string>(
    lang === "fr" ? card.defaultMessageFr : card.defaultMessageEn
  );
  const [senderName, setSenderName] = useState("With love, Clara");
  const [envelopeColor, setEnvelopeColor] =
    useState<CardOrder["envelopeColor"]>("Cotton Ivory");
  const [paperStock, setPaperStock] =
    useState<CardOrder["paperStock"]>("350gsm Cotton");

  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("both");
  const [recipientEmailsInput, setRecipientEmailsInput] = useState("");
  const [emailSubject, setEmailSubject] = useState(
    `${card.titleEn} — Warm Wishes from ConnectLn Keepsake`
  );
  const [loadingSavedRecipients, setLoadingSavedRecipients] = useState(false);

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("CA");
  const [postalCode, setPostalCode] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState<CardOrder | null>(null);
  const [orderEmailCampaign, setOrderEmailCampaign] =
    useState<EmailCampaign | null>(null);
  const [orderEmailLogs, setOrderEmailLogs] = useState<EmailDeliveryLog[]>([]);

  const parsedRecipients = useMemo(
    () => parseRecipientList(recipientEmailsInput),
    [recipientEmailsInput]
  );

  const totalPrice =
    deliveryMode === "digital"
      ? 0
      : Number(
          (card.price + (paperStock === "Handmade Stock" ? 3 : 0)).toFixed(2)
        );

  async function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRecipientEmailsInput((prev) =>
      prev.trim() ? `${prev.trim()}\n${text.trim()}` : text.trim()
    );
    e.target.value = "";
  }

  async function handleLoadSavedRecipients() {
    setLoadingSavedRecipients(true);
    try {
      const res = await fetch("/api/email/logs");
      const data = (await res.json()) as {
        savedRecipients?: EmailRecipient[];
      };
      const saved = data.savedRecipients ?? [];
      if (saved.length > 0) {
        const formatted = saved
          .map((r) => (r.name ? `${r.name} <${r.email}>` : r.email))
          .join("\n");
        setRecipientEmailsInput((prev) =>
          prev.trim() ? `${prev.trim()}\n${formatted}` : formatted
        );
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingSavedRecipients(false);
    }
  }

  function applyPreset(presetLang: Lang, text: string) {
    setMessageLang(presetLang);
    setMessage(text);
    setSide("inside");
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const needsPhysical = deliveryMode === "physical" || deliveryMode === "both";
    const needsEmail = deliveryMode === "digital" || deliveryMode === "both";

    if (!senderName.trim() || !message.trim()) {
      setError("Please fill in your greeting message and sender signature.");
      return;
    }
    if (
      needsPhysical &&
      (!recipientName.trim() ||
        !recipientPhone.trim() ||
        !addressLine1.trim() ||
        !city.trim() ||
        !postalCode.trim())
    ) {
      setError(
        "Please fill in all recipient shipping fields for physical mail delivery."
      );
      return;
    }
    if (needsEmail && parsedRecipients.length === 0) {
      setError(
        "Please enter at least one valid email address to deliver your digital card."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardId: card.id,
          deliveryMode,
          recipientName:
            recipientName.trim() ||
            parsedRecipients[0]?.name ||
            "Email Recipients",
          recipientPhone,
          addressLine1,
          city,
          state,
          postalCode,
          senderName,
          message,
          messageLang,
          envelopeColor,
          paperStock,
          recipientEmails: parsedRecipients,
          emailSubject,
          sendEmailNow: needsEmail,
        }),
      });
      const data = (await res.json()) as {
        order?: CardOrder;
        emailCampaign?: EmailCampaign | null;
        emailLogs?: EmailDeliveryLog[];
        error?: string;
      };
      if (!res.ok || !data.order) {
        setError(data.error || "Could not place your order.");
      } else {
        setCreatedOrder(data.order);
        setOrderEmailCampaign(data.emailCampaign ?? null);
        setOrderEmailLogs(data.emailLogs ?? []);
      }
    } catch {
      setError("Network error while submitting your order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (createdOrder) {
    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/cards/${card.id}`
        : `/cards/${card.id}`;

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-[#E5E0D8] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EDF5EE] text-[#22543D]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
            ORDER CONFIRMED · CONNECTLN KEEPSAKE STUDIO
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1B2A4A]">
            {createdOrder.deliveryMode === "digital"
              ? `Your ${createdOrder.cardTitle} e-card is delivered!`
              : `Your ${createdOrder.cardTitle} card is queued!`}
          </h1>
          <p className="mt-2 text-sm text-[#5A6475]">
            {createdOrder.deliveryMode === "digital"
              ? `Dispatched digitally in your ${createdOrder.envelopeColor} envelope presentation.`
              : `We will hand-finish it on ${createdOrder.paperStock}, seal it in a ${createdOrder.envelopeColor} envelope, and dispatch it to ${createdOrder.recipientName} in ${createdOrder.city}.`}
          </p>

          <div className="mt-6 rounded-2xl border border-dashed border-[#B8935A] bg-[#FAF9F7] p-5">
            <p className="text-xs uppercase tracking-wider text-[#7C6239]">
              Order & Dispatch Code
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#1B2A4A]">
              {createdOrder.id}
            </p>
            <p className="mt-1 text-xs text-[#5A6475]">
              Estimated delivery: {createdOrder.estimatedDelivery} · Paid $
              {createdOrder.amount.toFixed(2)}
            </p>
          </div>

          {orderEmailLogs.length > 0 && (
            <div className="mt-6 rounded-2xl border border-[#E5E0D8] bg-[#FAF9F7] p-5 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2A4A]">
                  <Mail className="h-4 w-4 text-[#B8935A]" />
                  Email Delivery Results ({orderEmailLogs.filter((l) => l.status !== "FAILED").length}/{orderEmailLogs.length} sent
                  {orderEmailCampaign ? ` · ${orderEmailCampaign.provider.toUpperCase()}` : ""})
                </h2>
                <Link
                  href="/email"
                  className="text-xs font-semibold text-[#1B2A4A] underline hover:text-[#B8935A]"
                >
                  Open Email & Share Hub
                </Link>
              </div>
              <div className="mt-3 space-y-2">
                {orderEmailLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span
                        className={`mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.status !== "FAILED"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {log.status}
                      </span>
                      <span className="font-semibold text-[#1B2A4A]">
                        {log.recipientName
                          ? `${log.recipientName} <${log.recipientEmail}>`
                          : log.recipientEmail}
                      </span>
                      {log.error && (
                        <p className="mt-1 text-rose-700">{log.error}</p>
                      )}
                    </div>
                    {log.previewUrl && (
                      <a
                        href={log.previewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#7C6239] underline hover:text-[#1B2A4A]"
                      >
                        Open Email Preview <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <MultiChannelShareBar
              cardId={card.id}
              artworkKey={card.artworkKey}
              occasion={card.occasionEn}
              envelopeColor={createdOrder.envelopeColor}
              paperStock={createdOrder.paperStock}
              title={card.titleEn}
              message={createdOrder.message}
              senderName={createdOrder.senderName}
              shareUrl={shareUrl}
              imageUrl={`/cards/${card.artworkKey}.png`}
              defaultPhone={createdOrder.recipientPhone}
            />
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/track-order?q=${encodeURIComponent(createdOrder.id)}`}
              className="rounded-full bg-[#1B2A4A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#121D34]"
            >
              Track this order
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[#D8D0C5] bg-white px-6 py-2.5 text-sm font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC]"
            >
              Send another card
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeSwatch =
    ENVELOPE_SWATCHES.find((s) => s.name === envelopeColor)?.hex || "#EFECE6";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6475] hover:text-[#1B2A4A]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to all greeting cards
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* LEFT: Live Interactive Card Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-[#E5E0D8] bg-[#F3F1EC] p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="inline-flex rounded-full border border-[#D8D0C5] bg-white p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSide("front")}
                  className={`rounded-full px-3.5 py-1 transition cursor-pointer ${
                    side === "front"
                      ? "bg-[#1B2A4A] text-white"
                      : "text-[#5A6475]"
                  }`}
                >
                  Front Cover
                </button>
                <button
                  type="button"
                  onClick={() => setSide("inside")}
                  className={`rounded-full px-3.5 py-1 transition cursor-pointer ${
                    side === "inside"
                      ? "bg-[#1B2A4A] text-white"
                      : "text-[#5A6475]"
                  }`}
                >
                  Inside Message
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSide((s) => (s === "front" ? "inside" : "front"))}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C6239] hover:text-[#1B2A4A] cursor-pointer"
              >
                <FlipHorizontal className="h-3.5 w-3.5" />
                Flip
              </button>
            </div>

            {/* Envelope Backdrop + Card */}
            <div className="relative mx-auto max-w-xs">
              <div
                className="absolute -bottom-3 -right-3 left-3 top-3 rounded-2xl border border-[#D8D0C5] shadow-md transition-colors"
                style={{ backgroundColor: activeSwatch }}
              />

              {side === "front" ? (
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-[#E5E0D8] bg-white shadow-xl">
                  <CardArtwork artworkKey={card.artworkKey} />
                </div>
              ) : (
                <div className="relative flex aspect-[3/4] flex-col justify-between rounded-2xl border border-[#E5E0D8] bg-white p-7 shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#ECE8E0] pb-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#B8935A]">
                      {card.occasionEn} · {card.occasionFr}
                    </span>
                    <span className="text-[10px] text-[#7C6239]">
                      {paperStock}
                    </span>
                  </div>

                  <div className="my-auto py-4 text-center">
                    <p className="font-serif text-xl italic leading-relaxed text-[#1B2A4A]">
                      &ldquo;{message || "Write your message..."}&rdquo;
                    </p>
                  </div>

                  <div className="border-t border-[#ECE8E0] pt-3 text-right">
                    <p className="font-serif text-base font-semibold text-[#1B2A4A]">
                      {senderName || "Your signature"}
                    </p>
                    <p className="text-[10px] text-[#7C6239]">
                      Sealed in {envelopeColor}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-7 flex items-center justify-between text-xs text-[#5A6475]">
              <span>Includes matching wax-sealed envelope</span>
              <span className="font-semibold text-[#1B2A4A]">
                ${totalPrice.toFixed(2)}
              </span>
            </div>

            <div className="mt-5">
              <MultiChannelShareBar
                compact
                cardId={card.id}
                artworkKey={card.artworkKey}
                occasion={card.occasionEn}
                envelopeColor={envelopeColor}
                paperStock={paperStock}
                title={card.titleEn}
                message={message}
                senderName={senderName}
                shareUrl={`/cards/${card.id}`}
                imageUrl={`/cards/${card.artworkKey}.png`}
                defaultPhone={recipientPhone}
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Customizer & Shipping Checkout */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h1 className="font-serif text-3xl font-semibold text-[#1B2A4A] sm:text-4xl">
                {card.titleEn}{" "}
                <span className="text-xl font-medium text-[#7C6239]">
                  · {card.titleFr}
                </span>
              </h1>
              <p className="mt-1.5 text-sm text-[#5A6475]">
                {lang === "fr" ? card.descriptionFr : card.descriptionEn}
              </p>
            </div>
            <div className="rounded-full bg-[#EFECE6] px-4 py-1.5 text-sm font-bold text-[#1B2A4A]">
              ${totalPrice.toFixed(2)}
            </div>
          </div>

          <form onSubmit={handleCheckout} className="mt-7 space-y-6">
            {/* Step 1: Message & Presets */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2A4A]">
                  <Sparkles className="h-4 w-4 text-[#B8935A]" />
                  1. Personalize your inside message
                </h2>
                <div className="inline-flex rounded-full border border-[#D8D0C5] bg-[#FAF9F7] p-0.5 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setMessageLang("en")}
                    className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                      messageLang === "en"
                        ? "bg-[#1B2A4A] text-white"
                        : "text-[#5A6475]"
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setMessageLang("fr")}
                    className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                      messageLang === "fr"
                        ? "bg-[#1B2A4A] text-white"
                        : "text-[#5A6475]"
                    }`}
                  >
                    Français
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {card.presets.map((preset, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => applyPreset(preset.lang, preset.text)}
                    className="rounded-full border border-[#D8D0C5] bg-[#FAF9F7] px-3 py-1 text-xs font-medium text-[#5A6475] hover:border-[#B8935A] hover:bg-[#F3F1EC] cursor-pointer"
                  >
                    {preset.labelEn} · {preset.labelFr}
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setSide("inside");
                }}
                placeholder="Write a heartfelt note..."
                className="mt-3 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
              />

              <div className="mt-3">
                <label className="block text-xs font-semibold text-[#5A6475]">
                  Sender Signature
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                />
              </div>
            </div>

            {/* Step 2: Paper Stock & Envelope */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2A4A]">
                <Mail className="h-4 w-4 text-[#B8935A]" />
                2. Paper stock &amp; wax-sealed envelope
              </h2>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      name: "350gsm Cotton",
                      desc: "Thick tactile cotton rag · $4.99 included",
                    },
                    {
                      name: "Handmade Stock",
                      desc: "Deckle-edge artisanal cotton · $7.99 (+$3.00)",
                    },
                  ] as const
                ).map((stock) => (
                  <button
                    key={stock.name}
                    type="button"
                    onClick={() => setPaperStock(stock.name)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      paperStock === stock.name
                        ? "border-[#1B2A4A] bg-[#F3F1EC] ring-1 ring-[#1B2A4A]"
                        : "border-[#D8D0C5] bg-[#FAF9F7] hover:border-[#B8935A]"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1B2A4A]">
                      {stock.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A6475]">
                      {stock.desc}
                    </p>
                  </button>
                ))}
              </div>

              <p className="mt-4 text-xs font-semibold text-[#5A6475]">
                Envelope Color
              </p>
              <div className="mt-2 flex flex-wrap gap-2.5">
                {ENVELOPE_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.name}
                    type="button"
                    onClick={() => setEnvelopeColor(swatch.name)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      envelopeColor === swatch.name
                        ? "border-[#1B2A4A] bg-[#1B2A4A] text-white"
                        : "border-[#D8D0C5] bg-[#FAF9F7] text-[#1B2A4A]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: swatch.hex }}
                    />
                    {swatch.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Delivery Channel, Email Batch & Shipping Address */}
            <div className="rounded-2xl border border-[#E5E0D8] bg-white p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1B2A4A]">
                <MapPin className="h-4 w-4 text-[#B8935A]" />
                3. Delivery Mode & Recipients
              </h2>

              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  {
                    id: "both" as DeliveryMode,
                    title: "Physical + Email All",
                    desc: `Mailed card ($${(card.price + (paperStock === "Handmade Stock" ? 3 : 0)).toFixed(2)}) + Email copy`,
                  },
                  {
                    id: "digital" as DeliveryMode,
                    title: "Digital Email Only",
                    desc: "Instant email to all ($0.00)",
                  },
                  {
                    id: "physical" as DeliveryMode,
                    title: "Physical Card Only",
                    desc: `Wax-sealed stationery ($${(card.price + (paperStock === "Handmade Stock" ? 3 : 0)).toFixed(2)})`,
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDeliveryMode(opt.id)}
                    className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                      deliveryMode === opt.id
                        ? "border-[#1B2A4A] bg-[#FAF9F7] ring-1 ring-[#1B2A4A]"
                        : "border-[#E5E0D8] bg-white hover:border-[#B8935A]"
                    }`}
                  >
                    <p className="text-xs font-bold text-[#1B2A4A]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#5A6475]">
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>

              {(deliveryMode === "digital" || deliveryMode === "both") && (
                <div className="mt-4 rounded-xl border border-[#E5E0D8] bg-[#FAF9F7] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-[#1B2A4A]">
                      <Mail className="h-3.5 w-3.5 text-[#B8935A]" />
                      Email Recipients (all guests / contacts)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC]">
                        <Upload className="h-3 w-3" />
                        Upload CSV
                        <input
                          type="file"
                          accept=".csv,.txt"
                          onChange={handleCsvUpload}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleLoadSavedRecipients}
                        disabled={loadingSavedRecipients}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D8D0C5] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1B2A4A] hover:bg-[#F3F1EC] cursor-pointer"
                      >
                        <Users className="h-3 w-3" />
                        {loadingSavedRecipients ? "Loading..." : "Load Saved Recipients"}
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Email Subject"
                    className="mt-2.5 w-full rounded-xl border border-[#D8D0C5] bg-white px-3 py-1.5 text-xs text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                  />

                  <textarea
                    rows={3}
                    value={recipientEmailsInput}
                    onChange={(e) => setRecipientEmailsInput(e.target.value)}
                    placeholder={"Claire Sterling <clara@example.com>, liam@example.com\nMaya Chen, maya@example.com"}
                    className="mt-2 w-full rounded-xl border border-[#D8D0C5] bg-white px-3 py-2 text-xs text-[#1B2A4A] placeholder:text-[#94A3B8] focus:border-[#B8935A] focus:outline-none"
                  />

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-[#7C6239]">
                      Parsed: {parsedRecipients.length} recipient
                      {parsedRecipients.length === 1 ? "" : "s"}
                    </span>
                    {parsedRecipients.slice(0, 6).map((r) => (
                      <span
                        key={r.email}
                        className="rounded-full bg-white px-2 py-0.5 text-[11px] text-[#1B2A4A] border border-[#E5E0D8]"
                      >
                        {r.name ? `${r.name} <${r.email}>` : r.email}
                      </span>
                    ))}
                    {parsedRecipients.length > 6 && (
                      <span className="text-[11px] text-[#5A6475]">
                        +{parsedRecipients.length - 6} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              {(deliveryMode === "physical" || deliveryMode === "both") && (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-[#5A6475]">
                        Recipient Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder="e.g. Claire Sterling"
                        className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A6475]">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                        placeholder="(415) 555-0148"
                        className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-semibold text-[#5A6475]">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      placeholder="420 Pacific Heights Blvd, Apt 4B"
                      className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                    />
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#5A6475]">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="San Francisco"
                        className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A6475]">
                        State / Region
                      </label>
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5A6475]">
                        ZIP / Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        placeholder="94115"
                        className="mt-1 w-full rounded-xl border border-[#D8D0C5] bg-[#FAF9F7] px-3.5 py-2 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-[#E5B8B8] bg-[#FDF2F2] px-4 py-3 text-xs font-medium text-[#8B2323]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#1B2A4A] py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Dispatching your keepsake card..."
                : deliveryMode === "digital"
                  ? `Email digital card to ${parsedRecipients.length || 0} recipient${parsedRecipients.length === 1 ? "" : "s"} · Free`
                  : deliveryMode === "both"
                    ? `Send physical card + email ${parsedRecipients.length} · $${totalPrice.toFixed(2)}`
                    : `Send physical card · $${totalPrice.toFixed(2)}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
