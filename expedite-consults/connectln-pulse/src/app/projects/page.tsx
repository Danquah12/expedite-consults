import AppShell from "@/components/AppShell";
import ProjectsBoard from "@/components/ProjectsBoard";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <ProjectsBoard initialProjects={db.projects} />
    </AppShell>
  );
}
