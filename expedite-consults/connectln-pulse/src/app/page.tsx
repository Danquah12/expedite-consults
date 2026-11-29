import AppShell from "@/components/AppShell";
import OverviewDashboard from "@/components/OverviewDashboard";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <OverviewDashboard db={db} />
    </AppShell>
  );
}
