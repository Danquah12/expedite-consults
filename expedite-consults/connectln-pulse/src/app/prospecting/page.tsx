import AppShell from "@/components/AppShell";
import ProspectingBoard from "@/components/ProspectingBoard";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ProspectingPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <ProspectingBoard initialProspects={db.prospects} />
    </AppShell>
  );
}
