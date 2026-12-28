import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { formatE164Phone } from '@/lib/connectin-sms';
import { isResendConfigured, isTwilioConfigured } from '@/lib/veritaslens/alert-delivery';
import { ensureAlertSchedulerStarted } from '@/lib/veritaslens/alert-scheduler';
import {
  AlertDeliveryChannel,
  AlertScope,
  hashAdminPin,
  isValidTimeZone,
  loadAlertConfig,
  MAX_INTERVAL_MINUTES,
  MAX_RECIPIENTS,
  MIN_INTERVAL_MINUTES,
  sanitizeConfigForResponse,
  saveAlertConfig,
  ScheduledAlertRecipient,
  verifyAdminAccess,
  withAlertConfigLock,
} from '@/lib/veritaslens/alert-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VALID_CHANNELS: AlertDeliveryChannel[] = ['sms', 'email', 'both'];
const VALID_SCOPES: AlertScope[] = ['all_breaking', 'fact_checks', 'blindspots'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizePhoneInput(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const str = String(raw ?? '').trim();
  if (!str) return { ok: false, error: 'Phone number is required for SMS alerts.' };
  const digits = str.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { ok: false, error: 'Enter a valid phone number (10 to 15 digits, e.g. +1 555 123 4567).' };
  }
  return { ok: true, value: formatE164Phone(str) };
}

function normalizeEmailInput(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const str = String(raw ?? '').trim().toLowerCase();
  if (!str) return { ok: false, error: 'Email address is required for email alerts.' };
  if (!EMAIL_REGEX.test(str)) {
    return { ok: false, error: 'Enter a valid email address (e.g. name@example.com).' };
  }
  return { ok: true, value: str };
}

function normalizeHour(raw: unknown, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(23, Math.floor(n)));
}

function parseRecipientFields(
  input: Record<string, unknown>,
  existing?: ScheduledAlertRecipient
): { ok: true; fields: Omit<ScheduledAlertRecipient, 'id' | 'createdAt' | 'updatedAt' | 'recentSentItemIds'> } | { ok: false; error: string } {
  const label = String(input.label ?? existing?.label ?? '').trim().slice(0, 60);
  if (!label) {
    return { ok: false, error: 'Enter a label for this recipient (e.g. News Desk Lead).' };
  }

  const rawChannel = String(input.channel ?? existing?.channel ?? 'sms') as AlertDeliveryChannel;
  const channel: AlertDeliveryChannel = VALID_CHANNELS.includes(rawChannel) ? rawChannel : 'sms';

  let phone: string | undefined = existing?.phone;
  if (channel === 'sms' || channel === 'both') {
    const rawPhone = input.phone !== undefined ? input.phone : existing?.phone;
    const checked = normalizePhoneInput(rawPhone);
    if (!checked.ok) return checked;
    phone = checked.value;
  } else if (input.phone !== undefined) {
    const p = String(input.phone || '').trim();
    if (!p) {
      phone = undefined;
    } else {
      const checked = normalizePhoneInput(p);
      if (!checked.ok) return checked;
      phone = checked.value;
    }
  }

  let email: string | undefined = existing?.email;
  if (channel === 'email' || channel === 'both') {
    const rawEmail = input.email !== undefined ? input.email : existing?.email;
    const checked = normalizeEmailInput(rawEmail);
    if (!checked.ok) return checked;
    email = checked.value;
  } else if (input.email !== undefined) {
    const e = String(input.email || '').trim();
    if (!e) {
      email = undefined;
    } else {
      const checked = normalizeEmailInput(e);
      if (!checked.ok) return checked;
      email = checked.value;
    }
  }

  const rawInterval = Number(input.intervalMinutes ?? existing?.intervalMinutes ?? 60);
  if (!Number.isFinite(rawInterval)) {
    return { ok: false, error: 'Select a valid alert interval.' };
  }
  const intervalMinutes = Math.round(rawInterval);
  if (intervalMinutes < MIN_INTERVAL_MINUTES || intervalMinutes > MAX_INTERVAL_MINUTES) {
    return {
      ok: false,
      error: `Interval must be between ${MIN_INTERVAL_MINUTES} minutes and ${MAX_INTERVAL_MINUTES} minutes (7 days).`,
    };
  }

  const rawScope = String(input.scope ?? existing?.scope ?? 'all_breaking') as AlertScope;
  const scope: AlertScope = VALID_SCOPES.includes(rawScope) ? rawScope : 'all_breaking';

  const enabled = input.enabled !== undefined ? Boolean(input.enabled) : existing?.enabled ?? true;
  const onlyWhenNew =
    input.onlyWhenNew !== undefined ? Boolean(input.onlyWhenNew) : existing?.onlyWhenNew ?? true;
  const quietHoursEnabled =
    input.quietHoursEnabled !== undefined
      ? Boolean(input.quietHoursEnabled)
      : existing?.quietHoursEnabled ?? false;
  const quietStartHour = normalizeHour(
    input.quietStartHour !== undefined ? input.quietStartHour : existing?.quietStartHour,
    22
  );
  const quietEndHour = normalizeHour(
    input.quietEndHour !== undefined ? input.quietEndHour : existing?.quietEndHour,
    7
  );
  const candidateTz = String(input.timeZone ?? existing?.timeZone ?? 'America/New_York').trim();
  const timeZone = isValidTimeZone(candidateTz) ? candidateTz : 'UTC';

  return {
    ok: true,
    fields: {
      label,
      channel,
      phone,
      email,
      enabled,
      intervalMinutes,
      scope,
      onlyWhenNew,
      quietHoursEnabled,
      quietStartHour,
      quietEndHour,
      timeZone,
      lastSentAt: existing?.lastSentAt,
      lastSentItemId: existing?.lastSentItemId,
      lastSentHeadline: existing?.lastSentHeadline,
      lastDeliveryStatus: existing?.lastDeliveryStatus,
      lastDeliveryNote: existing?.lastDeliveryNote,
      lastManualTestAt: existing?.lastManualTestAt,
    },
  };
}

export async function GET(req: NextRequest) {
  ensureAlertSchedulerStarted();
  try {
    const { config, storageMode } = await loadAlertConfig();
    const access = await verifyAdminAccess(req, config);
    return NextResponse.json(
      {
        ok: true,
        storageMode,
        authorized: access.authorized,
        pinProtected: access.pinProtected,
        envPinLocked: access.envPinLocked,
        providers: {
          twilioConfigured: isTwilioConfigured(),
          resendConfigured: isResendConfigured(),
        },
        config: sanitizeConfigForResponse(config, access.authorized),
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err: any) {
    console.error('[veritaslens/alerts/config GET error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to load alert configuration.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  ensureAlertSchedulerStarted();
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return await withAlertConfigLock(async () => {
      const { config } = await loadAlertConfig();
      const access = await verifyAdminAccess(req, config);
      if (!access.authorized) {
        return NextResponse.json(
          { ok: false, error: 'Admin passcode required to add recipients.', pinProtected: true },
          { status: 401 }
        );
      }

      if (config.recipients.length >= MAX_RECIPIENTS) {
        return NextResponse.json(
          { ok: false, error: `Maximum of ${MAX_RECIPIENTS} scheduled recipients reached.` },
          { status: 400 }
        );
      }

      const parsed = parseRecipientFields(body);
      if (!parsed.ok) {
        return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
      }

      const nowIso = new Date().toISOString();
      const newRecipient: ScheduledAlertRecipient = {
        id: `rec-${crypto.randomUUID().slice(0, 10)}`,
        ...parsed.fields,
        recentSentItemIds: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      config.recipients.push(newRecipient);
      const storageMode = await saveAlertConfig(config);
      const sanitized = sanitizeConfigForResponse(config, true);
      const created = sanitized.recipients.find((r) => r.id === newRecipient.id);

      return NextResponse.json(
        {
          ok: true,
          storageMode,
          authorized: true,
          pinProtected: access.pinProtected,
          envPinLocked: access.envPinLocked,
          providers: {
            twilioConfigured: isTwilioConfigured(),
            resendConfigured: isResendConfigured(),
          },
          recipient: created,
          config: sanitized,
        },
        { status: 201 }
      );
    });
  } catch (err: any) {
    console.error('[veritaslens/alerts/config POST error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to save recipient.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  ensureAlertSchedulerStarted();
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    return await withAlertConfigLock(async () => {
      const { config } = await loadAlertConfig();
      const access = await verifyAdminAccess(req, config);
      if (!access.authorized) {
        return NextResponse.json(
          { ok: false, error: 'Admin passcode required to update alert settings.', pinProtected: true },
          { status: 401 }
        );
      }

      if (typeof body.masterEnabled === 'boolean') {
        config.masterEnabled = body.masterEnabled;
      }

      if (body.setAdminPin !== undefined) {
        if (access.envPinLocked) {
          return NextResponse.json(
            { ok: false, error: 'Admin passcode is managed by the server environment variable.' },
            { status: 400 }
          );
        }
        const rawPin = String(body.setAdminPin ?? '').trim();
        if (!rawPin) {
          config.adminPinHash = undefined;
        } else if (rawPin.length < 4 || rawPin.length > 64) {
          return NextResponse.json(
            { ok: false, error: 'Admin passcode must be between 4 and 64 characters.' },
            { status: 400 }
          );
        } else {
          config.adminPinHash = hashAdminPin(rawPin);
        }
      }

      const recipientId = typeof body.recipientId === 'string' ? body.recipientId : '';
      if (recipientId) {
        const idx = config.recipients.findIndex((r) => r.id === recipientId);
        if (idx < 0) {
          return NextResponse.json({ ok: false, error: 'Recipient not found.' }, { status: 404 });
        }
        const existing = config.recipients[idx];
        const parsed = parseRecipientFields(body, existing);
        if (!parsed.ok) {
          return NextResponse.json({ ok: false, error: parsed.error }, { status: 400 });
        }
        config.recipients[idx] = {
          ...existing,
          ...parsed.fields,
          updatedAt: new Date().toISOString(),
        };
      }

      const storageMode = await saveAlertConfig(config);
      const pinProtected = access.envPinLocked || Boolean(config.adminPinHash);
      return NextResponse.json({
        ok: true,
        storageMode,
        authorized: true,
        pinProtected,
        envPinLocked: access.envPinLocked,
        providers: {
          twilioConfigured: isTwilioConfigured(),
          resendConfigured: isResendConfigured(),
        },
        config: sanitizeConfigForResponse(config, true),
      });
    });
  } catch (err: any) {
    console.error('[veritaslens/alerts/config PATCH error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to update alert configuration.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  ensureAlertSchedulerStarted();
  try {
    const queryId = req.nextUrl.searchParams.get('id') || '';
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const recipientId = queryId || (typeof body.recipientId === 'string' ? body.recipientId : '');

    if (!recipientId) {
      return NextResponse.json({ ok: false, error: 'Recipient ID is required.' }, { status: 400 });
    }

    return await withAlertConfigLock(async () => {
      const { config } = await loadAlertConfig();
      const access = await verifyAdminAccess(req, config);
      if (!access.authorized) {
        return NextResponse.json(
          { ok: false, error: 'Admin passcode required to remove recipients.', pinProtected: true },
          { status: 401 }
        );
      }

      const beforeLen = config.recipients.length;
      config.recipients = config.recipients.filter((r) => r.id !== recipientId);
      if (config.recipients.length === beforeLen) {
        return NextResponse.json({ ok: false, error: 'Recipient not found.' }, { status: 404 });
      }

      const storageMode = await saveAlertConfig(config);
      return NextResponse.json({
        ok: true,
        storageMode,
        authorized: true,
        pinProtected: access.pinProtected,
        envPinLocked: access.envPinLocked,
        providers: {
          twilioConfigured: isTwilioConfigured(),
          resendConfigured: isResendConfigured(),
        },
        config: sanitizeConfigForResponse(config, true),
      });
    });
  } catch (err: any) {
    console.error('[veritaslens/alerts/config DELETE error]', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unable to remove recipient.' },
      { status: 500 }
    );
  }
}
