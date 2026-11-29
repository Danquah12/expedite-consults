import AppShell from "@/components/AppShell";
import LogTodayView from "@/components/LogTodayView";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function LogTodayPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <LogTodayView
        initialLogs={db.logs}
        siteUrls={db.sites.map((site) => site.url)}
      />
    </AppShell>
  );
}
