import fs from "fs";
import os from "os";
import path from "path";
import { createInitialDatabase } from "./seed";
import type { ConnectLnDatabase } from "./types";

const PRIMARY_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DIR, "connectln-leads.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-leads.json");

let activeFilePath: string | null = null;

function resolveStoreFile(): string {
  if (activeFilePath) return activeFilePath;

  try {
    if (!fs.existsSync(PRIMARY_DIR)) {
      fs.mkdirSync(PRIMARY_DIR, { recursive: true });
    }
    const probe = path.join(PRIMARY_DIR, ".write-probe");
    fs.writeFileSync(probe, "ok", "utf8");
    fs.unlinkSync(probe);
    activeFilePath = PRIMARY_FILE;
    return activeFilePath;
  } catch {
    activeFilePath = FALLBACK_FILE;
    return activeFilePath;
  }
}

export function readDatabase(): ConnectLnDatabase {
  const filePath = resolveStoreFile();
  try {
    if (!fs.existsSync(filePath)) {
      const initial = createInitialDatabase();
      writeDatabase(initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnDatabase>;
    const initial = createInitialDatabase();
    return {
      users: Array.isArray(parsed.users) ? parsed.users : initial.users,
      discoveredLeads: Array.isArray(parsed.discoveredLeads)
        ? parsed.discoveredLeads
        : initial.discoveredLeads,
      crmLists: Array.isArray(parsed.crmLists) ? parsed.crmLists : initial.crmLists,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : initial.tasks,
      team: Array.isArray(parsed.team) ? parsed.team : initial.team,
      accessRequests: Array.isArray(parsed.accessRequests)
        ? parsed.accessRequests
        : initial.accessRequests,
    };
  } catch {
    const initial = createInitialDatabase();
    writeDatabase(initial);
    return initial;
  }
}

export function writeDatabase(db: ConnectLnDatabase): void {
  const filePath = resolveStoreFile();
  try {
    fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf8");
  } catch {
    activeFilePath = FALLBACK_FILE;
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(db, null, 2), "utf8");
  }
}
