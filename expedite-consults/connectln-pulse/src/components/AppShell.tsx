"use client";

import React, { useState, useEffect, useCallback } from "react";
import Navbar from "./Navbar";
import AskModal from "./AskModal";
import type { ConnectLnDatabase } from "@/lib/types";

interface AppShellProps {
  initialDb?: ConnectLnDatabase;
  children: React.ReactNode;
}

export default function AppShell({ initialDb, children }: AppShellProps) {
  const [db, setDb] = useState<ConnectLnDatabase | null>(initialDb ?? null);
  const [askOpen, setAskOpen] = useState(false);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as ConnectLnDatabase;
        setDb(data);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    if (!initialDb) {
      refreshState();
    }
  }, [initialDb, refreshState]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAskOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setAskOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleMarkAllRead = async () => {
    setDb((prev) =>
      prev
        ? {
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }
        : prev
    );
    await fetch("/api/state", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "markNotificationsRead" }),
    });
  };

  return (
    <div className="min-h-screen bg-[#0A0D13] text-zinc-100">
      <Navbar
        notifications={db?.notifications ?? []}
        onMarkAllRead={handleMarkAllRead}
        onOpenAsk={() => {
          refreshState();
          setAskOpen(true);
        }}
        monitoredCount={db?.sites.length ?? 15}
      />
      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">{children}</main>
      <AskModal open={askOpen} onClose={() => setAskOpen(false)} db={db} />
    </div>
  );
}
