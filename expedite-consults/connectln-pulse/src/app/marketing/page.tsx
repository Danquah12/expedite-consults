import AppShell from "@/components/AppShell";
import MarketingView from "@/components/MarketingView";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function MarketingPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <MarketingView initialCampaigns={db.campaigns} />
    </AppShell>
  );
}
