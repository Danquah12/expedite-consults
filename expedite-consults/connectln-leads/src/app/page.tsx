import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { discoverLeadsForQuery } from "@/lib/lead-generator";
import { readDatabase } from "@/lib/storage";
import { CrmWorkspace } from "@/components/CrmWorkspace";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const db = readDatabase();
  const initialLeads = discoverLeadsForQuery(
    "plumbers in maryland",
    "Google Maps"
  );

  return (
    <CrmWorkspace
      userEmail={session.email}
      initialLeads={initialLeads}
      initialLists={db.crmLists}
      initialTasks={db.tasks}
      initialTeam={db.team}
    />
  );
}
