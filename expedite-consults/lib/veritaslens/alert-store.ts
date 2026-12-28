import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { auth, isManager } from '@/auth';
import { cleanEnv } from '@/lib/veritaslens/alert-delivery';

export type AlertScope = 'all_breaking' | 'fact_checks' | 'blindspots';
export type AlertDeliveryChannel = 'sms' | 'email' | 'both';
export type StorageMode = 'persistent_volume' | 'local_file';

export interface ScheduledAlertRecipient {
  id: string;
  label: string;
  channel: AlertDeliveryChannel;
  phone?: string;
  email?: string;
  enabled: boolean;
  intervalMinutes: number;
  scope: AlertScope;
  onlyWhenNew: boolean;
  quietHoursEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  timeZone: string;
  lastSentAt?: string;
  lastSentItemId?: string;
  lastSentHeadline?: string;
  recentSentItemIds: string[];
  lastDeliveryStatus?: 'sent' | 'skipped' | 'error';
  lastDeliveryNote?: string;
  lastManualTestAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AlertDeliveryLogEntry {
  id: string;
  timestamp: string;
  recipientId: string;
  recipientLabel: string;
  channel: 'sms' | 'email';
  to: string;
  trigger: 'scheduled' | 'manual_test' | 'manual_run';
  headline: string;
  status: 'sent' | 'skipped' | 'error';
  providerId?: string;
  note?: string;
}

export interface VeritasAlertConfig {
  version: 1;
  masterEnabled: boolean;
  adminPinHash?: string;
  recipients: ScheduledAlertRecipient[];
  deliveryLog: AlertDeliveryLogEntry[];
  lastSchedulerCheckAt?: string;
  updatedAt: string;
}

export interface SanitizedRecipient extends Omit<ScheduledAlertRecipient, 'recentSentItemIds'> {
  nextDueAt: string | null;
}

export interface SanitizedAlertConfig {
  version: 1;
  masterEnabled: boolean;
  recipients: SanitizedRecipient[];
  deliveryLog: AlertDeliveryLogEntry[];
  lastSchedulerCheckAt?: string;
  updatedAt: string;
}

export const MAX_RECIPIENTS = 20;
export const MIN_INTERVAL_MINUTES = 15;
export const MAX_INTERVAL_MINUTES = 10080; // 7 days
export const MAX_DELIVERY_LOG = 50;
export const MAX_RECENT_SENT_IDS = 30;

export function resolveStorageLocation(): { filePath: string; storageMode: StorageMode } {
  const overrideDir = cleanEnv(process.env.VERITASLENS_DATA_DIR);
  if (overrideDir) {
    fs.mkdirSync(overrideDir, { recursive: true });
    return {
      filePath: path.join(overrideDir, 'veritaslens-alerts.json'),
      storageMode: overrideDir.startsWith('/data') ? 'persistent_volume' : 'local_file',
    };
  }

  if (process.platform !== 'win32') {
    try {
      fs.accessSync('/data', fs.constants.W_OK);
      return {
        filePath: '/data/veritaslens-alerts.json',
        storageMode: 'persistent_volume',
      };
    } catch {
      // Fall through to local project directory
    }
  }

  const localDir = path.join(process.cwd(), '.veritaslens-data');
  fs.mkdirSync(localDir, { recursive: true });
  return {
    filePath: path.join(localDir, 'veritaslens-alerts.json'),
    storageMode: 'local_file',
  };
}

export function createDefaultConfig(): VeritasAlertConfig {
  return {
    version: 1,
    masterEnabled: true,
    recipients: [],
    deliveryLog: [],
    updatedAt: new Date().toISOString(),
  };
}

let configLockChain: Promise<unknown> = Promise.resolve();

export function withAlertConfigLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = configLockChain.then(fn, fn);
  configLockChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export async function loadAlertConfig(): Promise<{
  config: VeritasAlertConfig;
  storageMode: StorageMode;
  filePath: string;
}> {
  const { filePath, storageMode } = resolveStorageLocation();
  try {
    const raw = await fs.promises.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VeritasAlertConfig>;
    const config: VeritasAlertConfig = {
      version: 1,
      masterEnabled: parsed.masterEnabled !== false,
      adminPinHash: typeof parsed.adminPinHash === 'string' && parsed.adminPinHash ? parsed.adminPinHash : undefined,
      recipients: Array.isArray(parsed.recipients)
        ? parsed.recipients.map((r) => ({
            ...r,
            recentSentItemIds: Array.isArray(r.recentSentItemIds) ? r.recentSentItemIds.slice(0, MAX_RECENT_SENT_IDS) : [],
          }))
        : [],
      deliveryLog: Array.isArray(parsed.deliveryLog) ? parsed.deliveryLog.slice(0, MAX_DELIVERY_LOG) : [],
      lastSchedulerCheckAt: parsed.lastSchedulerCheckAt,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
    return { config, storageMode, filePath };
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return { config: createDefaultConfig(), storageMode, filePath };
    }
    console.warn('[veritaslens/alert-store] Failed to read config, using defaults:', err?.message);
    return { config: createDefaultConfig(), storageMode, filePath };
  }
}

export async function saveAlertConfig(config: VeritasAlertConfig): Promise<StorageMode> {
  const { filePath, storageMode } = resolveStorageLocation();
  config.updatedAt = new Date().toISOString();
  config.deliveryLog = config.deliveryLog.slice(0, MAX_DELIVERY_LOG);
  const serialized = JSON.stringify(config, null, 2);
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;

  try {
    await fs.promises.writeFile(tmpPath, serialized, 'utf8');
    await fs.promises.rename(tmpPath, filePath);
  } catch {
    try {
      await fs.promises.unlink(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    await fs.promises.writeFile(filePath, serialized, 'utf8');
  }

  return storageMode;
}

export function hashAdminPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyHashedPin(pin: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(pin, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyAdminAccess(
  req: Request,
  config: VeritasAlertConfig
): Promise<{ authorized: boolean; pinProtected: boolean; envPinLocked: boolean }> {
  const envPin = cleanEnv(process.env.VERITASLENS_ADMIN_PIN);
  const envPinLocked = Boolean(envPin);
  const pinProtected = envPinLocked || Boolean(config.adminPinHash);

  if (!pinProtected) {
    return { authorized: true, pinProtected: false, envPinLocked: false };
  }

  const providedPin = cleanEnv(req.headers.get('x-veritaslens-admin-pin') || undefined);
  if (providedPin) {
    if (envPinLocked && safeCompareStrings(providedPin, envPin)) {
      return { authorized: true, pinProtected: true, envPinLocked: true };
    }
    if (!envPinLocked && config.adminPinHash && verifyHashedPin(providedPin, config.adminPinHash)) {
      return { authorized: true, pinProtected: true, envPinLocked: false };
    }
  }

  try {
    const session = await auth();
    const email = session?.user?.email;
    if (email && isManager(email)) {
      return { authorized: true, pinProtected: true, envPinLocked };
    }
  } catch {
    // Ignore session lookup failures when checking header auth
  }

  return { authorized: false, pinProtected: true, envPinLocked };
}

export function maskPhone(phone?: string): string | undefined {
  if (!phone) return undefined;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  const tail = digits.slice(-4);
  const prefix = phone.trim().startsWith('+') && digits.length > 10 ? `+${digits.slice(0, digits.length - 10)} ` : '';
  return `${prefix}••• ••• ${tail}`;
}

export function maskEmail(email?: string): string | undefined {
  if (!email) return undefined;
  const atIdx = email.indexOf('@');
  if (atIdx <= 0) return '••••';
  const local = email.slice(0, atIdx);
  const domain = email.slice(atIdx + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}•••@${domain}`;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function isInsideQuietHours(
  recipient: Pick<
    ScheduledAlertRecipient,
    'quietHoursEnabled' | 'quietStartHour' | 'quietEndHour' | 'timeZone'
  >,
  now: Date
): boolean {
  if (!recipient.quietHoursEnabled) return false;
  const start = recipient.quietStartHour;
  const end = recipient.quietEndHour;
  if (start === end) return false;

  const tz = isValidTimeZone(recipient.timeZone) ? recipient.timeZone : 'UTC';
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(now);
  const hour = Number.parseInt(hourStr, 10);
  if (!Number.isFinite(hour)) return false;

  if (start < end) {
    return hour >= start && hour < end;
  }
  // Overnight window (e.g. 22 -> 7)
  return hour >= start || hour < end;
}

export function computeNextDueAt(
  recipient: ScheduledAlertRecipient,
  masterEnabled: boolean
): string | null {
  if (!masterEnabled || !recipient.enabled) return null;
  if (!recipient.lastSentAt) return new Date().toISOString();
  const lastMs = Date.parse(recipient.lastSentAt);
  if (!Number.isFinite(lastMs)) return new Date().toISOString();
  const dueMs = lastMs + recipient.intervalMinutes * 60_000;
  return new Date(Math.max(dueMs, Date.now())).toISOString();
}

export function sanitizeConfigForResponse(
  config: VeritasAlertConfig,
  authorized: boolean
): SanitizedAlertConfig {
  return {
    version: 1,
    masterEnabled: config.masterEnabled,
    lastSchedulerCheckAt: config.lastSchedulerCheckAt,
    updatedAt: config.updatedAt,
    recipients: config.recipients.map((r) => {
      const { recentSentItemIds: _omit, ...rest } = r;
      return {
        ...rest,
        phone: authorized ? r.phone : maskPhone(r.phone),
        email: authorized ? r.email : maskEmail(r.email),
        nextDueAt: computeNextDueAt(r, config.masterEnabled),
      };
    }),
    deliveryLog: config.deliveryLog.map((entry) => ({
      ...entry,
      to: authorized
        ? entry.to
        : entry.channel === 'email'
          ? maskEmail(entry.to) || '••••'
          : maskPhone(entry.to) || '••••',
    })),
  };
}
