"use client";

import React, { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { useConnectLn } from "@/components/ConnectLnContext";

export default function SettingsPage() {
  const { currentUser, settings, updateProfile, updateSettings } = useConnectLn();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setBio(currentUser.bio);
      setLocation(currentUser.location);
      setWebsite(currentUser.website);
    }
  }, [currentUser]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await updateProfile({ name, bio, location, website });
    setSaving(false);
    if (ok) {
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2200);
    }
  }

  const toggleRows: {
    key: keyof typeof settings;
    label: string;
    description: string;
  }[] = [
    {
      key: "emailNotifications",
      label: "Email notifications",
      description: "Receive a daily digest of replies and top interactions.",
    },
    {
      key: "pushNotifications",
      label: "Live activity alerts",
      description: "Highlight unread mentions, likes, and new followers.",
    },
    {
      key: "readReceipts",
      label: "Direct message read receipts",
      description: "Let people know when you have viewed their message.",
    },
    {
      key: "privateAccount",
      label: "Protect posts",
      description: "Only approved followers can view your timeline.",
    },
    {
      key: "compactFeed",
      label: "Compact feed density",
      description: "Tighter vertical padding between posts in your timeline.",
    },
  ];

  return (
    <div>
      <div className="sticky top-0 z-20 border-b border-[#E5E7EB] bg-white/95 px-4 py-4 backdrop-blur">
        <h1 className="text-xl font-extrabold tracking-tight text-[#0F172A]">
          Settings
        </h1>
        <p className="text-xs text-[#64748B]">
          Manage your ConnectLn Social profile, privacy, and feed preferences
        </p>
      </div>

      <div className="space-y-6 p-4 sm:p-6">
        {/* Profile Information */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">
              Profile Details
            </h2>
            {savedBanner && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Bio
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Website
              </label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#2563EB] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#1D4ED8] disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>

        {/* Preferences */}
        <section className="rounded-2xl border border-[#E5E7EB] bg-[#F8FAFC] p-5">
          <h2 className="mb-4 text-base font-bold text-[#0F172A]">
            Preferences &amp; Privacy
          </h2>

          <div className="divide-y divide-[#E5E7EB]">
            {toggleRows.map((row) => {
              const enabled = settings[row.key];
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {row.label}
                    </p>
                    <p className="text-xs text-[#64748B]">{row.description}</p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() =>
                      void updateSettings({ [row.key]: !enabled })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
                      enabled ? "bg-[#2563EB]" : "bg-[#CBD5E1]"
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                        enabled ? "translate-x-5.5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
