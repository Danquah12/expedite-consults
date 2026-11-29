import fs from "fs/promises";
import os from "os";
import path from "path";
import { SEED_CASE_STUDIES, SEED_CONSULTATIONS } from "./data";
import type {
  CaseStudy,
  ConnectLnDatabase,
  ConsultationRecord,
  ConsultationStatus,
} from "./types";

const PRIMARY_DB_PATH = path.join(process.cwd(), ".data", "connectln-studio.json");
const FALLBACK_DB_PATH = path.join(os.tmpdir(), "connectln-studio.json");

let activeDbPath: string | null = null;

function createSeedDatabase(): ConnectLnDatabase {
  return {
    caseStudies: SEED_CASE_STUDIES,
    consultations: SEED_CONSULTATIONS,
  };
}

async function ensureWritablePath(): Promise<string> {
  if (activeDbPath) return activeDbPath;

  try {
    await fs.mkdir(path.dirname(PRIMARY_DB_PATH), { recursive: true });
    await fs.access(path.dirname(PRIMARY_DB_PATH), fs.constants.W_OK);
    activeDbPath = PRIMARY_DB_PATH;
    return activeDbPath;
  } catch {
    await fs.mkdir(path.dirname(FALLBACK_DB_PATH), { recursive: true });
    activeDbPath = FALLBACK_DB_PATH;
    return activeDbPath;
  }
}

async function readDatabase(): Promise<ConnectLnDatabase> {
  const dbPath = await ensureWritablePath();

  try {
    const raw = await fs.readFile(dbPath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnDatabase>;

    const db: ConnectLnDatabase = {
      caseStudies:
        Array.isArray(parsed.caseStudies) && parsed.caseStudies.length > 0
          ? parsed.caseStudies
          : SEED_CASE_STUDIES,
      consultations: Array.isArray(parsed.consultations)
        ? parsed.consultations
        : SEED_CONSULTATIONS,
    };

    return db;
  } catch {
    const seeded = createSeedDatabase();
    await writeDatabase(seeded);
    return seeded;
  }
}

async function writeDatabase(db: ConnectLnDatabase): Promise<void> {
  const dbPath = await ensureWritablePath();
  await fs.writeFile(dbPath, JSON.stringify(db, null, 2), "utf-8");
}

export async function getCaseStudies(category?: string): Promise<CaseStudy[]> {
  const db = await readDatabase();
  if (!category || category === "All") {
    return db.caseStudies;
  }
  return db.caseStudies.filter((item) => item.category === category);
}

export async function getConsultations(): Promise<ConsultationRecord[]> {
  const db = await readDatabase();
  return [...db.consultations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function addConsultation(
  input: Omit<ConsultationRecord, "id" | "referenceCode" | "createdAt" | "status">
): Promise<ConsultationRecord> {
  const db = await readDatabase();
  const nextNumber = 844 + db.consultations.length;
  const newRecord: ConsultationRecord = {
    ...input,
    id: `cons-${Date.now()}`,
    referenceCode: `CL-2026-${nextNumber}`,
    status: "New",
    createdAt: new Date().toISOString(),
  };

  db.consultations.unshift(newRecord);
  await writeDatabase(db);
  return newRecord;
}

export async function updateConsultationStatus(
  id: string,
  status: ConsultationStatus,
  notes?: string
): Promise<ConsultationRecord | null> {
  const db = await readDatabase();
  const index = db.consultations.findIndex((item) => item.id === id);
  if (index === -1) return null;

  const updated: ConsultationRecord = {
    ...db.consultations[index],
    status,
    ...(typeof notes === "string" ? { notes } : {}),
  };

  db.consultations[index] = updated;
  await writeDatabase(db);
  return updated;
}
