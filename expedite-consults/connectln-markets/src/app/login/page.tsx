"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Lock, Mail, User, ArrowRight, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("admin@connectln.app");
  const [password, setPassword] = useState("password123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          name: mode === "register" ? name : undefined,
          email,
          password,
        }),
      });
      const data = (await res.json()) as { error?: string; ok?: boolean };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Authentication failed.");
        setLoading(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error connecting to ConnectLn Markets terminal.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090E1A] px-4 py-12">
      {/* Subtle institutional radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(56, 189, 248, 0.14), transparent 55%), radial-gradient(circle at 80% 80%, rgba(16, 185, 129, 0.06), transparent 45%)",
        }}
      />

      <div className="relative z-10 w-full max-w-[430px] rounded-2xl border border-[#1E2E52] bg-[#111B33] p-8 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        {/* Top Brand Badge */}
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-gradient-to-br from-[#29A8DF] to-[#0284C7] shadow-[0_0_24px_rgba(56,189,248,0.35)]">
            <BarChart3 className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            ConnectLn Markets AI
          </h1>
          <p className="mt-1.5 text-sm font-medium text-slate-400">
            World Markets Quantitative Terminal
          </p>
          <span className="mt-2 rounded-full border border-[#1E2E52] bg-[#090E1A] px-2.5 py-0.5 text-[11px] font-medium text-[#38BDF8]">
            markets.connectln.app
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label
                htmlFor="full-name"
                className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="full-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="email-address"
              className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="email-address"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@connectln.app"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/30 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs font-medium text-[#FCA5A5]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#29A8DF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(41,168,223,0.35)] transition hover:bg-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {mode === "login"
                  ? "Connecting to Terminal..."
                  : "Creating Account..."}
              </>
            ) : (
              <>
                {mode === "login"
                  ? "Sign In to Terminal"
                  : "Create Terminal Account"}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-[#1E2E52] pt-5 text-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode((m) => (m === "login" ? "register" : "login"));
            }}
            className="cursor-pointer text-xs font-medium text-slate-400 transition hover:text-[#38BDF8]"
          >
            {mode === "login" ? (
              <>
                New to ConnectLn Markets?{" "}
                <span className="font-semibold text-[#38BDF8]">
                  Create Account
                </span>
              </>
            ) : (
              <>
                Already have terminal access?{" "}
                <span className="font-semibold text-[#38BDF8]">Sign In</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
