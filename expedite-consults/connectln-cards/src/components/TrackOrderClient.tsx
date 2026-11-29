"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Circle, Package, Search, Truck } from "lucide-react";
import type { CardOrder } from "@/lib/types";
import { GoldZigzag } from "./GoldZigzag";
import { useLanguage } from "./LanguageProvider";

export function TrackOrderClient() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") || "CLN-2026-101";

  const [query, setQuery] = useState(initialQ);
  const [orders, setOrders] = useState<CardOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function runLookup(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/orders?q=${encodeURIComponent(q.trim())}`);
      const data = (await res.json()) as { orders?: CardOrder[] };
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQ) {
      void runLookup(initialQ);
    }
  }, [initialQ]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runLookup(query);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#7C6239]">
          {t.trackOrder.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-[#1B2A4A]">
          {t.trackOrder.title}
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#5A6475]">
          {t.trackOrder.subtitle}
        </p>
        <GoldZigzag className="mx-auto mt-5 max-w-md" />
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-8 flex max-w-xl flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C6239]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.trackOrder.placeholder}
            className="w-full rounded-full border border-[#D8D0C5] bg-white py-3 pl-10 pr-4 text-sm text-[#1B2A4A] focus:border-[#B8935A] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-[#1B2A4A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#121D34] disabled:opacity-60 cursor-pointer"
        >
          {loading ? "Searching..." : t.trackOrder.searchBtn}
        </button>
      </form>

      <div className="mt-3 text-center text-xs text-[#5A6475]">
        {t.trackOrder.sampleHint}{" "}
        <button
          type="button"
          onClick={() => {
            setQuery("CLN-2026-101");
            void runLookup("CLN-2026-101");
          }}
          className="font-mono font-semibold text-[#1B2A4A] underline decoration-[#B8935A] cursor-pointer"
        >
          CLN-2026-101
        </button>{" "}
        or phone{" "}
        <button
          type="button"
          onClick={() => {
            setQuery("4155550148");
            void runLookup("4155550148");
          }}
          className="font-mono font-semibold text-[#1B2A4A] underline decoration-[#B8935A] cursor-pointer"
        >
          4155550148
        </button>
      </div>

      {/* Results */}
      <div className="mt-10 space-y-6">
        {searched && !loading && orders.length === 0 && (
          <div className="rounded-3xl border border-[#E5E0D8] bg-white p-8 text-center">
            <Package className="mx-auto h-10 w-10 text-[#B8935A]" />
            <h2 className="mt-3 font-serif text-2xl font-semibold text-[#1B2A4A]">
              No matching order found
            </h2>
            <p className="mt-1 text-sm text-[#5A6475]">
              Check your tracking ID (like CLN-2026-101) or try sending a new greeting card.
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-full bg-[#1B2A4A] px-5 py-2 text-xs font-semibold text-white"
            >
              Browse cards
            </Link>
          </div>
        )}

        {orders.map((order) => (
          <div
            key={order.id}
            className="overflow-hidden rounded-3xl border border-[#E5E0D8] bg-white shadow-sm"
          >
            {/* Header Summary */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECE8E0] bg-[#F3F1EC] px-6 py-4">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7C6239]">
                  {order.id}
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#1B2A4A]">
                  {order.cardTitle}{" "}
                  <span className="text-base text-[#7C6239]">
                    · {order.cardTitleFr}
                  </span>
                </h2>
              </div>

              <div className="flex items-center gap-2 rounded-full bg-[#1B2A4A] px-4 py-1.5 text-xs font-semibold text-white">
                <Truck className="h-3.5 w-3.5 text-[#E5CFA4]" />
                <span>{order.status}</span>
              </div>
            </div>

            <div className="grid gap-6 p-6 md:grid-cols-12">
              {/* Timeline */}
              <div className="md:col-span-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7C6239]">
                  Journey Timeline
                </p>
                <ol className="mt-4 space-y-4">
                  {order.trackingEvents.map((ev, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {ev.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-[#2F6644]" />
                        ) : (
                          <Circle className="h-5 w-5 text-[#D8D0C5]" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p
                            className={`text-sm font-semibold ${
                              ev.completed ? "text-[#1B2A4A]" : "text-[#8A94A6]"
                            }`}
                          >
                            {ev.title}
                          </p>
                          <span className="text-[11px] text-[#7C6239]">
                            {ev.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-[#5A6475]">{ev.location}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Order Details Card */}
              <div className="space-y-4 rounded-2xl border border-[#ECE8E0] bg-[#FAF9F7] p-4 text-xs md:col-span-5">
                <div>
                  <p className="font-bold uppercase tracking-wider text-[#7C6239]">
                    Recipient
                  </p>
                  <p className="mt-1 font-semibold text-[#1B2A4A]">
                    {order.recipientName}
                  </p>
                  <p className="text-[#5A6475]">
                    {order.addressLine1}, {order.city}, {order.state} {order.postalCode}
                  </p>
                  <p className="mt-0.5 text-[#5A6475]">
                    Phone: {order.recipientPhone}
                  </p>
                </div>

                <div className="border-t border-[#E5E0D8] pt-3">
                  <p className="font-bold uppercase tracking-wider text-[#7C6239]">
                    Paper &amp; Envelope
                  </p>
                  <p className="mt-1 text-[#1B2A4A]">
                    {order.paperStock} · {order.envelopeColor}
                  </p>
                  <p className="mt-0.5 text-[#5A6475]">
                    Est. delivery: {order.estimatedDelivery} · ${order.amount.toFixed(2)}
                  </p>
                </div>

                <div className="border-t border-[#E5E0D8] pt-3">
                  <p className="font-bold uppercase tracking-wider text-[#7C6239]">
                    Inside Message
                  </p>
                  <p className="mt-1 italic text-[#1B2A4A]">
                    &ldquo;{order.message}&rdquo;
                  </p>
                  <p className="mt-1 text-right font-semibold text-[#5A6475]">
                    — {order.senderName}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
