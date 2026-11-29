import AppShell from "@/components/AppShell";
import AdminConfigView from "@/components/AdminConfigView";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <AdminConfigView initialAdmin={db.admin} />
    </AppShell>
  );
}
