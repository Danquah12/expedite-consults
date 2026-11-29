"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { X, Calendar, Clock, MapPin, ShieldCheck, CheckCircle2, Sparkles, ArrowRight } from "lucide-react";
import { BookingRecord, CITIES, CityCode, formatUsd, LocalService, PaymentMode } from "@/lib/types";
import { ServiceArtwork } from "./ServiceIcons";

interface BookingModalProps {
  service: LocalService | null;
  city: CityCode;
  defaultName?: string;
  defaultPhone?: string;
  defaultPlus?: boolean;
  onClose: () => void;
  onBooked?: (booking: BookingRecord) => void;
}

const PAYMENT_MODES: PaymentMode[] = ["Apple Pay", "Card", "ConnectLn Wallet", "Pay After Service"];

const DEFAULT_STREET_BY_CITY: Record<CityCode, string> = {
  NYC: "245 W 74th St, Apt 6B",
  ATX: "1804 Barton Springs Rd",
  SFO: "718 Valencia St, Unit 4",
  LDN: "42 Redchurch St, Flat 3",
};

export function BookingModal({
  service,
  city,
  defaultName = "Claire Bennett",
  defaultPhone = "+1 (212) 555-0148",
  defaultPlus = false,
  onClose,
  onBooked,
}: BookingModalProps) {
  const cityInfo = CITIES.find((c) => c.code === city) ?? CITIES[0];
  const todayStr = new Date().toISOString().split("T")[0];

  const [customerName, setCustomerName] = useState(defaultName);
  const [customerPhone, setCustomerPhone] = useState(defaultPhone);
  const [address, setAddress] = useState(
    `${DEFAULT_STREET_BY_CITY[city]}, ${cityInfo.neighborhoods[0]}, ${cityInfo.name}`
  );
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(service?.timeSlots[0] || "11:00 AM");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("Apple Pay");
  const [connectlnPlus, setConnectlnPlus] = useState(defaultPlus);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (service) {
      setTimeSlot(service.timeSlots[0] || "11:00 AM");
      setAddress(`${DEFAULT_STREET_BY_CITY[city]}, ${cityInfo.neighborhoods[0]}, ${cityInfo.name}`);
      setConfirmed(null);
      setError(null);
    }
  }, [service, city, cityInfo]);

  if (!service) return null;

  const basePrice = service.cityPricing[city];
  const discount = connectlnPlus && basePrice >= 99 ? 25 : 0;
  const finalAmount = Math.max(39, basePrice - discount);
  const availability = service.cityAvailability[city];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!service) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          city,
          customerName,
          customerPhone,
          address,
          date,
          timeSlot,
          paymentMode,
          connectlnPlus,
          notes,
        }),
      });
      const data = (await res.json()) as { booking?: BookingRecord; error?: string };
      if (!res.ok || !data.booking) {
        setError(data.error || "Unable to complete booking.");
        return;
      }
      setConfirmed(data.booking);
      onBooked?.(data.booking);
    } catch {
      setError("Network error while booking slot. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <ServiceArtwork iconKey={service.iconKey} className="w-11 h-11 shrink-0" />
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                {service.category} · {cityInfo.label}
              </span>
              <h2 id="booking-modal-title" className="text-lg font-bold text-[#0D1838] leading-tight">
                {service.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
            aria-label="Close booking modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 space-y-5">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    Slot Confirmed
                  </span>
                  <span className="text-xs font-mono font-bold text-slate-600">
                    {confirmed.bookingCode}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0D1838] mt-1.5">
                  Pro {confirmed.proName} is scheduled!
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Arriving on <span className="font-semibold text-slate-900">{confirmed.date}</span> at{" "}
                  <span className="font-semibold text-slate-900">{confirmed.timeSlot}</span> ({cityInfo.name}).
                  Protected by ConnectLn Guarantee (up to $10,000 damage cover).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <div>
                <p className="text-xs text-slate-500">Assigned Professional</p>
                <p className="font-semibold text-slate-900">{confirmed.proName} (★ {confirmed.proRating})</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Payable ({confirmed.paymentMode})</p>
                <p className="font-bold text-[#2563EB]">{formatUsd(confirmed.amount)}</p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-slate-500">Service Address</p>
                <p className="font-medium text-slate-800">{confirmed.address}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                Done
              </button>
              <Link
                href="/customer"
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-xs transition"
              >
                Manage in Customer Hub
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#0D1838]">
                {availability.prosOnline} verified pros online in {cityInfo.name} · ~{availability.etaMins} min ETA
              </span>
              <span className="font-bold text-[#2563EB]">
                Duration: {service.durationMins} mins
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder="+1 (212) 555-0148"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
                Service Address ({cityInfo.name})
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="Street address, apartment, suite..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                  Preferred Date
                </label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                  <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                  Time Slot
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {service.timeSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        timeSlot === slot
                          ? "bg-[#2563EB] text-white border-[#2563EB]"
                          : "bg-white text-slate-700 border-slate-200 hover:border-blue-300"
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Payment Mode
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PAYMENT_MODES.map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border text-center transition ${
                      paymentMode === mode
                        ? "bg-indigo-50 border-[#3B28CC] text-[#3B28CC]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-[#3B28CC] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#0D1838]">
                    Apply ConnectLn Plus Priority Benefit
                  </p>
                  <p className="text-[11px] text-slate-600">
                    60-min priority arrival, $0 inspection fee {basePrice >= 99 ? "& $25 instant off" : ""}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={connectlnPlus}
                onChange={(e) => setConnectlnPlus(e.target.checked)}
                className="h-4 w-4 rounded accent-[#3B28CC]"
              />
            </label>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Instructions for Pro (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="Buzzer code, parking info, appliance model..."
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-extrabold text-[#0D1838]">
                    {formatUsd(finalAmount)}
                  </span>
                  {discount > 0 && (
                    <span className="text-xs line-through text-slate-400">
                      {formatUsd(basePrice)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  $25 On-Time Credit if pro is late
                </p>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
              >
                {submitting ? "Confirming..." : "Confirm Booking"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
