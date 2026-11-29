import fs from "fs/promises";
import os from "os";
import path from "path";
import type {
  ConnectLnFitnessStore,
  Consultation,
  ConsultationStatus,
  Enrollment,
  EnrollmentStatus,
} from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DATA_DIR, "connectln-fitness.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-fitness.json");

const SEED_STORE: ConnectLnFitnessStore = {
  consultations: [
    {
      id: "cons-101",
      name: "Jordan Mercer",
      phone: "+1 (512) 555-0142",
      email: "jordan.mercer@example.com",
      goal: "Fat Loss & Core Conditioning (-22 lbs / 10 kg)",
      preferredSlot: "Morning (7:00 AM - 9:00 AM CST)",
      notes:
        "Working 50-hour tech weeks in Austin, TX; need a sustainable 4-day barbell + conditioning plan.",
      status: "scheduled",
      createdAt: "2026-11-24T09:15:00.000Z",
    },
    {
      id: "cons-102",
      name: "Elena Rostova",
      phone: "+1 (212) 555-0188",
      email: "elena.rostova@example.com",
      goal: "Body Recomposition & Strength",
      preferredSlot: "Evening (6:00 PM - 8:00 PM CST)",
      notes:
        "High-protein Mediterranean meal structure & glute/upper-back hypertrophy focus.",
      status: "pending",
      createdAt: "2026-11-25T14:40:00.000Z",
    },
    {
      id: "cons-103",
      name: "Devon Brooks",
      phone: "+1 (312) 555-0164",
      email: "devon.brooks@example.com",
      goal: "Lean Muscle Gain (+14 lbs / 6.4 kg)",
      preferredSlot: "Afternoon (12:00 PM - 2:00 PM CST)",
      notes:
        "Plateaued at 158 lbs (71.5 kg) for 8 months in Chicago. Want structured progressive overload.",
      status: "completed",
      createdAt: "2026-11-21T11:05:00.000Z",
    },
    {
      id: "cons-104",
      name: "Claire Bennett",
      phone: "+44 20 7946 0821",
      email: "claire.bennett@example.co.uk",
      goal: "Mobility & Athletic Performance",
      preferredSlot: "Morning (7:00 AM - 9:00 AM CST)",
      notes:
        "Training in London, UK for a half-marathon while maintaining lower-body strength.",
      status: "pending",
      createdAt: "2026-11-26T06:30:00.000Z",
    },
  ],
  enrollments: [
    {
      id: "enr-201",
      name: "Trevor Callahan",
      phone: "+1 (512) 555-0193",
      email: "trevor.callahan@example.com",
      planId: "pro",
      planName: "Transformation Pro",
      billingCycle: "quarterly",
      amountUsd: 381,
      goal: "Fat Loss (-26 lbs / 12 kg in 16 weeks)",
      startDate: "2026-11-20",
      status: "active",
      createdAt: "2026-11-20T10:15:00.000Z",
    },
    {
      id: "enr-202",
      name: "Hannah Lindqvist",
      phone: "+1 (416) 555-0137",
      email: "hannah.l@example.ca",
      planId: "elite",
      planName: "Elite 1-on-1",
      billingCycle: "monthly",
      amountUsd: 249,
      goal: "Executive Wellness & Strength (Toronto, ON)",
      startDate: "2026-11-25",
      status: "active",
      createdAt: "2026-11-25T08:50:00.000Z",
    },
    {
      id: "enr-203",
      name: "Malcolm Vance-Hayes",
      phone: "+1 (646) 555-0155",
      email: "malcolm.hayes@example.com",
      planId: "starter",
      planName: "Starter",
      billingCycle: "monthly",
      amountUsd: 79,
      goal: "Lean Muscle Bulk (+10 lbs / 4.5 kg)",
      startDate: "2026-11-28",
      status: "pending",
      createdAt: "2026-11-26T07:10:00.000Z",
    },
  ],
};

let resolvedStorePath: string | null = null;

async function getWritableStorePath(): Promise<string> {
  if (resolvedStorePath) return resolvedStorePath;

  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    const testHandle = await fs.open(PRIMARY_FILE, "a");
    await testHandle.close();
    resolvedStorePath = PRIMARY_FILE;
    return PRIMARY_FILE;
  } catch {
    resolvedStorePath = FALLBACK_FILE;
    return FALLBACK_FILE;
  }
}

export async function readStore(): Promise<ConnectLnFitnessStore> {
  const filePath = await getWritableStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    if (!raw.trim()) {
      await writeStore(SEED_STORE);
      return structuredClone(SEED_STORE);
    }
    const parsed = JSON.parse(raw) as Partial<ConnectLnFitnessStore>;
    return {
      consultations: Array.isArray(parsed.consultations)
        ? parsed.consultations
        : structuredClone(SEED_STORE.consultations),
      enrollments: Array.isArray(parsed.enrollments)
        ? parsed.enrollments
        : structuredClone(SEED_STORE.enrollments),
    };
  } catch {
    await writeStore(SEED_STORE);
    return structuredClone(SEED_STORE);
  }
}

export async function writeStore(store: ConnectLnFitnessStore): Promise<void> {
  const filePath = await getWritableStorePath();
  try {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(store, null, 2), "utf8");
  } catch {
    await fs.writeFile(FALLBACK_FILE, JSON.stringify(store, null, 2), "utf8");
    resolvedStorePath = FALLBACK_FILE;
  }
}

export async function addConsultation(
  input: Omit<Consultation, "id" | "status" | "createdAt">
): Promise<Consultation> {
  const store = await readStore();
  const record: Consultation = {
    ...input,
    id: `cons-${Date.now().toString().slice(-6)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.consultations.unshift(record);
  await writeStore(store);
  return record;
}

export async function updateConsultationStatus(
  id: string,
  status: ConsultationStatus
): Promise<Consultation | null> {
  const store = await readStore();
  const target = store.consultations.find((c) => c.id === id);
  if (!target) return null;
  target.status = status;
  await writeStore(store);
  return target;
}

export async function addEnrollment(
  input: Omit<Enrollment, "id" | "status" | "createdAt">
): Promise<Enrollment> {
  const store = await readStore();
  const record: Enrollment = {
    ...input,
    id: `enr-${Date.now().toString().slice(-6)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.enrollments.unshift(record);
  await writeStore(store);
  return record;
}

export async function updateEnrollmentStatus(
  id: string,
  status: EnrollmentStatus
): Promise<Enrollment | null> {
  const store = await readStore();
  const target = store.enrollments.find((e) => e.id === id);
  if (!target) return null;
  target.status = status;
  await writeStore(store);
  return target;
}
