import { ShieldCheck, Sparkles, Terminal } from "lucide-react";
import { CareersBoard } from "@/components/CareersBoard";
import { readStore } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function CareersPage() {
  const store = await readStore();

  return (
    <div>
      <section className="bg-cyber-grid py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
            CAREERS AT CONNECTLN SHIELD
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Do deep security &amp; engineering work that matters
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-300">
            No checkbox-auditing factories. Work directly with CISOs, CTOs,
            and product teams across the US and globally to break, harden, and
            build resilient software.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3 max-w-3xl">
            <div className="rounded-xl border border-white/10 bg-[#0B172A]/80 p-4">
              <Terminal className="h-4 w-4 text-[#38BDF8]" />
              <p className="mt-2 text-sm font-semibold text-white">
                Research &amp; Lab Time
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Dedicated certification budget (OSCP, BSCP, AWS Security) &amp;
                research days.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B172A]/80 p-4">
              <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
              <p className="mt-2 text-sm font-semibold text-white">
                Remote-Friendly US &amp; Global
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Hubs in San Francisco, New York, Austin, and London with remote
                autonomy.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B172A]/80 p-4">
              <Sparkles className="h-4 w-4 text-[#38BDF8]" />
              <p className="mt-2 text-sm font-semibold text-white">
                Direct Impact
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Small senior teams where your findings and code ship directly to
                production.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 text-slate-900">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <CareersBoard
            openings={store.careers}
            initialApplicationsCount={store.applications.length}
          />
        </div>
      </section>
    </div>
  );
}
