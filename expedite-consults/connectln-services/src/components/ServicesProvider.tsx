"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { X, ShieldCheck, CheckCircle2, UserCircle2, Sparkles } from "lucide-react";
import { AuthUser, BookingRecord, CityCode, isValidCityCode, LocalService } from "@/lib/types";
import { BookingModal } from "./BookingModal";

export type PolicyKey =
  | "about"
  | "privacy"
  | "terms"
  | "refund"
  | "faq";

const POLICY_CONTENT: Record<
  PolicyKey,
  { title: string; subtitle: string; points: { heading: string; body: string }[] }
> = {
  about: {
    title: "About ConnectLn Services",
    subtitle: "ConnectLn Services connects households and offices with background-checked local professionals.",
    points: [
      {
        heading: "Operating Footprint",
        body: "ConnectLn Services Inc. runs hyperlocal dispatch hubs across New York (NYC), Austin (ATX), San Francisco (SFO), and London (LDN) from 7 AM – 11 PM EST every day.",
      },
      {
        heading: "Vetted Professionals",
        body: "Every technician undergoes government ID verification, multi-jurisdiction background screening, and hands-on trade calibration before going live on services.connectln.app.",
      },
      {
        heading: "Transparent Fixed Pricing",
        body: "Upfront USD rate cards ($49–$299) with zero surprise inspection markups for ConnectLn Plus members and 30–90 day service warranties.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "Your contact details and service address are encrypted and shared only for active dispatch.",
    points: [
      {
        heading: "Masked Calling & Data Minimization",
        body: "Customer phone numbers are masked post-completion, and location coordinates are retained only for warranty claims and SLA audits.",
      },
      {
        heading: "Zero Third-Party Ad Resale",
        body: "ConnectLn Services never sells household booking history or diagnostic reports to external brokers.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    subtitle: "Clear commitments between customers, verified pros, and ConnectLn Services Inc.",
    points: [
      {
        heading: "ConnectLn Guarantee (Up to $10,000 Damage Cover)",
        body: "Eligible bookings performed by assigned ConnectLn pros are protected against accidental property damage up to $10,000 when reported within 48 hours.",
      },
      {
        heading: "Standardized OEM Parts",
        body: "Any replacement spares billed on-site include a digital warranty slip inside your Customer Hub.",
      },
    ],
  },
  refund: {
    title: "Refund & Cancellation Policy",
    subtitle: "Flexible rescheduling and automatic On-Time Arrival protection.",
    points: [
      {
        heading: "Free Cancellation & Rescheduling",
        body: "Reschedule or cancel up to 2 hours before your slot at zero fee directly from the Customer Hub.",
      },
      {
        heading: "On-Time Arrival $25 Credit",
        body: "If an assigned professional arrives more than 15 minutes past the scheduled window, claim a $25 instant ConnectLn Wallet credit in one click.",
      },
    ],
  },
  faq: {
    title: "Help Center & FAQ",
    subtitle: "Dedicated Support is available 7 AM – 11 PM EST every day at support@connectln.app or +1 (212) 555-0160.",
    points: [
      {
        heading: "How does ConnectLn Plus work?",
        body: "ConnectLn Plus unlocks priority 60-minute arrival windows, $0 inspection fee, and $25 off standard services above $99.",
      },
      {
        heading: "How do I claim my $25 late-arrival credit?",
        body: "Open Customer Hub (/customer) and click 'Claim $25 Arrival Credit' on any delayed booking. Credits apply immediately to your wallet.",
      },
      {
        heading: "How can skilled technicians join ConnectLn Services?",
        body: "Visit Become a Pro (/partner) to submit your trade profile and initiate background verification.",
      },
    ],
  },
};

interface ServicesContextValue {
  city: CityCode;
  setCity: (city: CityCode) => void;
  user: AuthUser | null;
  signIn: (user: AuthUser) => void;
  signOut: () => void;
  openAuthModal: () => void;
  openBookingModal: (service: LocalService) => void;
  openPolicyModal: (key: PolicyKey) => void;
  notify: (msg: string) => void;
}

const ServicesContext = createContext<ServicesContextValue | null>(null);

export function useServices() {
  const ctx = useContext(ServicesContext);
  if (!ctx) {
    throw new Error("useServices must be used inside ServicesProvider");
  }
  return ctx;
}

export function ServicesProvider({ children }: { children: React.ReactNode }) {
  const [city, setCityState] = useState<CityCode>("NYC");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [bookingService, setBookingService] = useState<LocalService | null>(null);
  const [policyModal, setPolicyModal] = useState<PolicyKey | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Auth form state
  const [loginName, setLoginName] = useState("Claire Bennett");
  const [loginPhone, setLoginPhone] = useState("+1 (212) 555-0148");
  const [loginRole, setLoginRole] = useState<AuthUser["role"]>("customer");

  useEffect(() => {
    try {
      const savedCity = window.localStorage.getItem("connectln_services_city");
      if (isValidCityCode(savedCity)) {
        setCityState(savedCity);
      }
      const savedUser = window.localStorage.getItem("connectln_services_user");
      if (savedUser) {
        setUser(JSON.parse(savedUser) as AuthUser);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setCity = useCallback((next: CityCode) => {
    setCityState(next);
    try {
      window.localStorage.setItem("connectln_services_city", next);
    } catch {
      // Ignore
    }
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const signIn = useCallback(
    (nextUser: AuthUser) => {
      setUser(nextUser);
      try {
        window.localStorage.setItem("connectln_services_user", JSON.stringify(nextUser));
      } catch {
        // Ignore
      }
      setAuthModalOpen(false);
      notify(`Signed in as ${nextUser.name}`);
    },
    [notify]
  );

  const signOut = useCallback(() => {
    setUser(null);
    try {
      window.localStorage.removeItem("connectln_services_user");
    } catch {
      // Ignore
    }
    notify("Signed out of ConnectLn Services");
  }, [notify]);

  const handleBooked = useCallback(
    (booking: BookingRecord) => {
      notify(`Confirmed ${booking.bookingCode} with ${booking.proName}`);
    },
    [notify]
  );

  function handleCustomSignIn(e: React.FormEvent) {
    e.preventDefault();
    signIn({
      name: loginName.trim() || "Claire Bennett",
      email: `${(loginName.trim() || "claire").toLowerCase().replace(/\s+/g, ".")}@connectln.app`,
      phone: loginPhone.trim() || "+1 (212) 555-0148",
      role: loginRole,
      connectlnPlus: true,
    });
  }

  return (
    <ServicesContext.Provider
      value={{
        city,
        setCity,
        user,
        signIn,
        signOut,
        openAuthModal: () => setAuthModalOpen(true),
        openBookingModal: (srv) => setBookingService(srv),
        openPolicyModal: (key) => setPolicyModal(key),
        notify,
      }}
    >
      {children}

      {/* Global Booking Modal */}
      <BookingModal
        service={bookingService}
        city={city}
        defaultName={user?.name || "Claire Bennett"}
        defaultPhone={user?.phone || "+1 (212) 555-0148"}
        defaultPlus={user?.connectlnPlus ?? true}
        onClose={() => setBookingService(null)}
        onBooked={handleBooked}
      />

      {/* Sign In Modal */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Sign in to ConnectLn Services"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <UserCircle2 className="w-6 h-6 text-[#2563EB]" />
                <div>
                  <h2 className="text-base font-bold text-[#0D1838]">Sign In to ConnectLn Services</h2>
                  <p className="text-xs text-slate-500">Access bookings, wallet credits &amp; pro portals</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="Close sign in modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Instant Demo Access
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      signIn({
                        name: "Claire Bennett",
                        email: "claire.bennett@connectln.app",
                        phone: "+1 (212) 555-0148",
                        role: "customer",
                        connectlnPlus: true,
                      })
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 hover:border-[#2563EB] hover:bg-blue-50/50 px-4 py-2.5 text-left transition cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0D1838]">Claire Bennett (Customer + Plus)</p>
                      <p className="text-xs text-slate-500">Manage bookings &amp; $25 arrival credits</p>
                    </div>
                    <span className="text-xs font-bold text-[#2563EB]">Sign In →</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      signIn({
                        name: "Marcus Vance",
                        email: "marcus.vance@connectln.app",
                        phone: "+1 (212) 555-0182",
                        role: "partner",
                        connectlnPlus: false,
                      })
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 hover:border-[#3B28CC] hover:bg-indigo-50/50 px-4 py-2.5 text-left transition cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0D1838]">Marcus Vance (Verified Pro)</p>
                      <p className="text-xs text-slate-500">Accept, start &amp; complete city jobs</p>
                    </div>
                    <span className="text-xs font-bold text-[#3B28CC]">Sign In →</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      signIn({
                        name: "Morgan Ellis",
                        email: "support@connectln.app",
                        phone: "+1 (212) 555-0160",
                        role: "enterprise",
                        connectlnPlus: true,
                      })
                    }
                    className="flex items-center justify-between rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/50 px-4 py-2.5 text-left transition cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0D1838]">Ops Command (Enterprise Admin)</p>
                      <p className="text-xs text-slate-500">Verify partners &amp; monitor city SLAs</p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700">Sign In →</span>
                  </button>
                </div>
              </div>

              <div className="relative flex items-center">
                <div className="grow border-t border-slate-200" />
                <span className="px-3 text-[11px] font-semibold uppercase text-slate-400">
                  Or continue with phone
                </span>
                <div className="grow border-t border-slate-200" />
              </div>

              <form onSubmit={handleCustomSignIn} className="space-y-3">
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="tel"
                    required
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="+1 (212) 555-..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#2563EB] focus:outline-none"
                  />
                  <select
                    value={loginRole}
                    onChange={(e) => setLoginRole(e.target.value as AuthUser["role"])}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="customer">Customer</option>
                    <option value="partner">Partner Pro</option>
                    <option value="enterprise">Enterprise Ops</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white py-2.5 text-sm font-bold transition cursor-pointer"
                >
                  Continue to ConnectLn Services
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Policy / FAQ Info Modal */}
      {policyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0D1838] text-white">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-cyan-300" />
                <h2 className="text-base font-bold">{POLICY_CONTENT[policyModal].title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setPolicyModal(null)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Close info modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">{POLICY_CONTENT[policyModal].subtitle}</p>
              <div className="space-y-3">
                {POLICY_CONTENT[policyModal].points.map((pt) => (
                  <div key={pt.heading} className="rounded-xl bg-slate-50 border border-slate-200/80 p-4">
                    <h3 className="text-sm font-bold text-[#0D1838] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#2563EB]" />
                      {pt.heading}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{pt.body}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setPolicyModal(null)}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1D4ED8]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl bg-[#0D1838] text-white px-4 py-3 text-sm font-semibold shadow-xl border border-blue-400/30">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </ServicesContext.Provider>
  );
}
