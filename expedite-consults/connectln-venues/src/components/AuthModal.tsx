"use client";

import React, { useEffect, useState } from "react";
import { X, Sparkles, Lock, Mail, User, Phone, CheckCircle2 } from "lucide-react";
import { useAuth } from "./AuthContext";
import { BrandMark } from "./BrandMark";

export function AuthModal() {
  const { authModalOpen, authMode, openAuthModal, closeAuthModal, setUser } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"couple" | "partner">("couple");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setError("");
  }, [authMode, authModalOpen]);

  if (!authModalOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authMode,
          name,
          email,
          phone,
          password,
          role,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to authenticate");
        return;
      }
      setUser(data.user);
      closeAuthModal();
    } catch {
      setError("Network error while connecting to ConnectLn Auth.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setEmail("couple@connectln.app");
    setPassword("ConnectLn@2026");
    setError("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="ConnectLn Venues Account Authentication"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#1E2A4A] bg-[#10172C] shadow-2xl shadow-black/60">
        <button
          onClick={closeAuthModal}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-[#1E2A4A] hover:text-white"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="border-b border-[#1E2A4A] bg-[#0B1022] px-6 py-5">
          <div className="flex items-center gap-3">
            <BrandMark size="md" />
            <div>
              <h2 className="font-serif-luxury text-2xl font-bold text-white">
                {authMode === "login"
                  ? "Welcome Back to ConnectLn"
                  : "Create Your ConnectLn Pass"}
              </h2>
              <p className="text-xs text-slate-400">
                Manage locked wedding dates, room blocks &amp; receipts
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 rounded-xl border border-[#1E2A4A] bg-[#070B19] p-1">
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                authMode === "login"
                  ? "bg-[#F5A623] text-[#070B19]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal("register")}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                authMode === "register"
                  ? "bg-[#F5A623] text-[#070B19]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Register
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {authMode === "register" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Couple or Organizer Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Julian & Clara Bennett"
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (310) 555-0188"
                      className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Account Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "couple" | "partner")}
                    className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] px-3 py-2.5 text-sm text-white focus:border-[#F5A623] focus:outline-none"
                  >
                    <option value="couple">Couple / Family</option>
                    <option value="partner">Venue / Vendor</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="couple@connectln.app"
                className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#1E2A4A] bg-[#070B19] py-2.5 pl-10 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#F5A623] focus:outline-none"
              />
            </div>
          </div>

          {authMode === "login" && (
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="flex w-full items-center justify-between rounded-xl border border-[#1E2A4A] bg-[#0B1022] px-3.5 py-2 text-left text-xs text-slate-300 transition hover:border-[#F5A623]/60"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />
                Use demo couple account (`couple@connectln.app`)
              </span>
              <span className="font-semibold text-[#F5A623]">Autofill</span>
            </button>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-[#3B1120] px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5A623] to-[#F5B014] px-4 py-3 text-sm font-bold text-[#070B19] shadow-lg shadow-[#F5A623]/20 transition hover:brightness-110 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            {submitting
              ? "Verifying..."
              : authMode === "login"
              ? "Sign In to ConnectLn"
              : "Create ConnectLn Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
