"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface AuthUser {
  name: string;
  email: string;
}

interface MarketplaceContextValue {
  savedIds: string[];
  compareIds: string[];
  user: AuthUser | null;
  authModalOpen: boolean;
  authMode: "signin" | "join";
  inquiriesCount: number;
  compareNotice: string | null;
  toggleSaved: (id: string) => void;
  toggleCompare: (id: string) => void;
  addCompare: (id: string) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  setCompareIds: (ids: string[]) => void;
  openAuthModal: (mode: "signin" | "join") => void;
  closeAuthModal: () => void;
  signInUser: (user: AuthUser) => void;
  signOutUser: () => void;
  refreshInquiriesCount: () => Promise<void>;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const SAVED_KEY = "connectln_motors_saved_ids";
const COMPARE_KEY = "connectln_motors_compare_ids";
const USER_KEY = "connectln_motors_user";

export function MarketplaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIdsState] = useState<string[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "join">("signin");
  const [inquiriesCount, setInquiriesCount] = useState(2);
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  const refreshInquiriesCount = useCallback(async () => {
    try {
      const res = await fetch("/api/inquiries", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { inquiries?: unknown[] };
        if (Array.isArray(data.inquiries)) {
          setInquiriesCount(data.inquiries.length);
        }
      }
    } catch {
      // Ignore network hiccups on background count fetch
    }
  }, []);

  useEffect(() => {
    try {
      const savedRaw = localStorage.getItem(SAVED_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (Array.isArray(parsed)) setSavedIds(parsed.map(String));
      }

      const compareRaw = localStorage.getItem(COMPARE_KEY);
      if (compareRaw) {
        const parsed = JSON.parse(compareRaw);
        if (Array.isArray(parsed)) {
          setCompareIdsState(parsed.map(String).slice(0, 3));
        }
      }

      const userRaw = localStorage.getItem(USER_KEY);
      if (userRaw) {
        const parsed = JSON.parse(userRaw) as AuthUser;
        if (parsed?.email) setUser(parsed);
      }
    } catch {
      // Ignore storage errors
    }

    void refreshInquiriesCount();
  }, [refreshInquiriesCount]);

  const persistSaved = (next: string[]) => {
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const persistCompare = (next: string[]) => {
    const trimmed = next.slice(0, 3);
    setCompareIdsState(trimmed);
    try {
      localStorage.setItem(COMPARE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore
    }
  };

  const toggleSaved = (id: string) => {
    if (savedIds.includes(id)) {
      persistSaved(savedIds.filter((item) => item !== id));
    } else {
      persistSaved([...savedIds, id]);
    }
  };

  const showNotice = (msg: string) => {
    setCompareNotice(msg);
    setTimeout(() => {
      setCompareNotice((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const toggleCompare = (id: string) => {
    if (compareIds.includes(id)) {
      persistCompare(compareIds.filter((item) => item !== id));
    } else if (compareIds.length >= 3) {
      showNotice("You can compare up to 3 vehicles at once. Remove one to add another.");
    } else {
      persistCompare([...compareIds, id]);
    }
  };

  const addCompare = (id: string) => {
    if (compareIds.includes(id)) return;
    if (compareIds.length >= 3) {
      showNotice("Compare tray is full (3 vehicles max).");
      return;
    }
    persistCompare([...compareIds, id]);
  };

  const removeCompare = (id: string) => {
    persistCompare(compareIds.filter((item) => item !== id));
  };

  const clearCompare = () => {
    persistCompare([]);
  };

  const setCompareIds = (ids: string[]) => {
    persistCompare(ids);
  };

  const openAuthModal = (mode: "signin" | "join") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  const signInUser = (nextUser: AuthUser) => {
    setUser(nextUser);
    setAuthModalOpen(false);
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore
    }
  };

  const signOutUser = () => {
    setUser(null);
    try {
      localStorage.removeItem(USER_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <MarketplaceContext.Provider
      value={{
        savedIds,
        compareIds,
        user,
        authModalOpen,
        authMode,
        inquiriesCount,
        compareNotice,
        toggleSaved,
        toggleCompare,
        addCompare,
        removeCompare,
        clearCompare,
        setCompareIds,
        openAuthModal,
        closeAuthModal,
        signInUser,
        signOutUser,
        refreshInquiriesCount,
      }}
    >
      {children}
      {compareNotice && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#071022] text-white px-4 py-3 text-sm font-medium shadow-xl border border-slate-700">
          {compareNotice}
        </div>
      )}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error("useMarketplace must be used inside MarketplaceProvider");
  }
  return ctx;
}
