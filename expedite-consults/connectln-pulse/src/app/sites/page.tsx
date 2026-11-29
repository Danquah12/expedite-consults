import { Suspense } from "react";
import AppShell from "@/components/AppShell";
import SitesDashboard from "@/components/SitesDashboard";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function SitesPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <Suspense
        fallback={
          <div className="rounded-xl border border-[#1D2330] bg-[#11151F] p-8 text-xs text-zinc-400">
            Loading site monitors...
          </div>
        }
      >
        <SitesDashboard
          initialSites={db.sites}
          initialDomains={db.domains}
          initialLastCheckAt={db.lastGlobalCheckAt}
        />
      </Suspense>
    </AppShell>
  );
}
