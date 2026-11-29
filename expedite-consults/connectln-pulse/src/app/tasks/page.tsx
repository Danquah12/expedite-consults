import AppShell from "@/components/AppShell";
import TasksBoard from "@/components/TasksBoard";
import { readDatabase } from "@/lib/storage";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const db = await readDatabase();

  return (
    <AppShell initialDb={db}>
      <TasksBoard initialTasks={db.tasks} />
    </AppShell>
  );
}
