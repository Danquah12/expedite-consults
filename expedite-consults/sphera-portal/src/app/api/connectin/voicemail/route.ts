import { NextResponse } from 'next/server';
import {
  firebaseKvDeleteItem,
  firebaseKvGetItem,
  firebaseKvListItems,
  firebaseKvSetItem,
} from '@/lib/connectin-firebase-kv';

export const dynamic = 'force-dynamic';

const VOICEMAIL_KV_MAP = 'connectln_voicemail_v1';
const VOICEMAIL_BUCKET_KEY = 'all_voicemails_v1';

export interface ConnectLnVoicemailItem {
  id: string;
  callerName: string;
  callerPhone?: string;
  callerEmail?: string;
  recipientName: string;
  recipientPhone?: string;
  recipientEmail?: string;
  groupTitle?: string;
  messageType?: 'voice' | 'text';
  audioDataUrl?: string;
  durationSec: number;
  transcript: string;
  createdAtIso: string;
  read: boolean;
}

function normStr(v?: string): string {
  return String(v || '').trim().toLowerCase();
}

function last10Digits(v?: string): string {
  const d = String(v || '').replace(/[^\d]/g, '');
  return d.length >= 7 ? d.slice(-10) : '';
}

function matchesRecipient(
  vm: ConnectLnVoicemailItem,
  viewer: { phone?: string; email?: string; name?: string }
): boolean {
  const vTel = last10Digits(viewer.phone);
  const vmTel = last10Digits(vm.recipientPhone);
  if (vTel && vmTel && vTel === vmTel) return true;

  const vEmail = normStr(viewer.email);
  const vmEmail = normStr(vm.recipientEmail);
  if (vEmail && vmEmail && vEmail === vmEmail) return true;

  const vName = normStr(viewer.name);
  const vmName = normStr(vm.recipientName);
  if (vName && vmName) {
    if (vName === vmName) return true;
    const vComp = vName.replace(/[^a-z0-9]/g, '');
    const vmComp = vmName.replace(/[^a-z0-9]/g, '');
    if (vComp.length >= 4 && vComp === vmComp) return true;
  }
  return false;
}

function matchesCaller(
  vm: ConnectLnVoicemailItem,
  viewer: { phone?: string; email?: string; name?: string }
): boolean {
  const vTel = last10Digits(viewer.phone);
  const vmTel = last10Digits(vm.callerPhone);
  if (vTel && vmTel && vTel === vmTel) return true;

  const vEmail = normStr(viewer.email);
  const vmEmail = normStr(vm.callerEmail);
  if (vEmail && vmEmail && vEmail === vmEmail) return true;

  const vName = normStr(viewer.name);
  const vmName = normStr(vm.callerName);
  if (vName && vmName) {
    if (vName === vmName) return true;
    const vComp = vName.replace(/[^a-z0-9]/g, '');
    const vmComp = vmName.replace(/[^a-z0-9]/g, '');
    if (vComp.length >= 4 && vComp === vmComp) return true;
  }
  return false;
}

function itemKeyForId(id: string): string {
  return `item_${String(id || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64)}`;
}

async function readAllVoicemails(): Promise<ConnectLnVoicemailItem[]> {
  const byId = new Map<string, ConnectLnVoicemailItem>();
  try {
    const entries = await firebaseKvListItems<any>(VOICEMAIL_KV_MAP, false);
    for (const entry of entries) {
      if (!entry?.data) continue;
      if (entry.key === VOICEMAIL_BUCKET_KEY && Array.isArray(entry.data?.items)) {
        for (const legacyItem of entry.data.items) {
          if (legacyItem?.id && !byId.has(legacyItem.id)) {
            byId.set(legacyItem.id, legacyItem);
          }
        }
      } else if (entry.key.startsWith('item_') && entry.data?.id) {
        byId.set(entry.data.id, entry.data as ConnectLnVoicemailItem);
      }
    }
  } catch {
    // Fallback to single legacy bucket read if list fails
    const bucket = await firebaseKvGetItem<{ items: ConnectLnVoicemailItem[] }>(
      VOICEMAIL_KV_MAP,
      VOICEMAIL_BUCKET_KEY
    ).catch(() => null);
    if (Array.isArray(bucket?.items)) {
      for (const item of bucket.items) {
        if (item?.id) byId.set(item.id, item);
      }
    }
  }
  return Array.from(byId.values());
}

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const viewerPhone = (url.searchParams.get('viewerPhone') || '').trim();
    const viewerEmail = (url.searchParams.get('viewerEmail') || '').trim();
    const viewerName = (url.searchParams.get('viewerName') || '').trim();

    if (!viewerPhone && !viewerEmail && !viewerName) {
      return NextResponse.json({ ok: true, voicemails: [], unreadCount: 0 });
    }

    const viewer = { phone: viewerPhone, email: viewerEmail, name: viewerName };
    const all = await readAllVoicemails();
    const voicemails = all
      .filter((vm) => matchesRecipient(vm, viewer) || matchesCaller(vm, viewer))
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso))
      .slice(0, 250);

    const unreadCount = voicemails.filter((vm) => !vm.read && matchesRecipient(vm, viewer)).length;
    return NextResponse.json({ ok: true, voicemails, unreadCount });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to load voicemails' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || '').trim().toLowerCase();
    const nowIso = new Date().toISOString();

    if (action === 'leave_voicemail') {
      const callerName = String(body?.callerName || '').trim() || 'ConnectLn Caller';
      const recipientName = String(body?.recipientName || '').trim() || 'ConnectLn Member';
      const rawAudio = typeof body?.audioDataUrl === 'string' ? body.audioDataUrl : '';
      const audioDataUrl =
        rawAudio.startsWith('data:audio/') && rawAudio.length <= 5000000 ? rawAudio : undefined;
      const transcript = String(body?.transcript || '').trim().slice(0, 2000);
      const durationSec = Math.max(1, Math.min(300, Number(body?.durationSec) || 1));
      const messageType: 'voice' | 'text' =
        body?.messageType === 'text' ? 'text' : audioDataUrl ? 'voice' : 'text';

      if (!audioDataUrl && !transcript) {
        return NextResponse.json(
          { ok: false, error: 'Voicemail audio or message transcript is required.' },
          { status: 400 }
        );
      }

      const item: ConnectLnVoicemailItem = {
        id: String(body?.id || `vm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        callerName: callerName.slice(0, 100),
        callerPhone: body?.callerPhone ? String(body.callerPhone).trim() : undefined,
        callerEmail: body?.callerEmail ? String(body.callerEmail).trim().toLowerCase() : undefined,
        recipientName: recipientName.slice(0, 100),
        recipientPhone: body?.recipientPhone ? String(body.recipientPhone).trim() : undefined,
        recipientEmail: body?.recipientEmail ? String(body.recipientEmail).trim().toLowerCase() : undefined,
        groupTitle: body?.groupTitle ? String(body.groupTitle).trim().slice(0, 120) : undefined,
        messageType,
        audioDataUrl,
        durationSec,
        transcript: transcript || 'Voice message recorded on ConnectLn.',
        createdAtIso: nowIso,
        read: false,
      };

      // Atomic fast per-key write (avoids multi-MB single-document contention/limits)
      await firebaseKvSetItem(VOICEMAIL_KV_MAP, itemKeyForId(item.id), item);
      return NextResponse.json({ ok: true, voicemail: item });
    }

    if (action === 'leave_group_message') {
      const callerName = String(body?.callerName || '').trim() || 'ConnectLn Caller';
      const groupTitle = String(body?.groupTitle || '').trim().slice(0, 120) || undefined;
      const messageType: 'voice' | 'text' = body?.messageType === 'text' ? 'text' : 'voice';
      const rawAudio = typeof body?.audioDataUrl === 'string' ? body.audioDataUrl : '';
      const audioDataUrl =
        rawAudio.startsWith('data:audio/') && rawAudio.length <= 5000000 ? rawAudio : undefined;
      const transcript = String(body?.transcript || '').trim().slice(0, 2000);
      const durationSec = Math.max(1, Math.min(300, Number(body?.durationSec) || 1));
      const rawRecipients = Array.isArray(body?.recipients) ? body.recipients.slice(0, 200) : [];

      if (rawRecipients.length === 0) {
        return NextResponse.json(
          { ok: false, error: 'At least one recipient is required.' },
          { status: 400 }
        );
      }
      if (!audioDataUrl && !transcript) {
        return NextResponse.json(
          { ok: false, error: 'Message text or voice recording is required.' },
          { status: 400 }
        );
      }

      const batchPrefix = `gm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const createdItems: ConnectLnVoicemailItem[] = rawRecipients.map((r: any, idx: number) => ({
        id: `${batchPrefix}_${idx}`,
        callerName: callerName.slice(0, 100),
        callerPhone: body?.callerPhone ? String(body.callerPhone).trim() : undefined,
        callerEmail: body?.callerEmail ? String(body.callerEmail).trim().toLowerCase() : undefined,
        recipientName: String(r?.name || 'ConnectLn Member').trim().slice(0, 100),
        recipientPhone: r?.phone ? String(r.phone).trim() : undefined,
        recipientEmail: r?.email ? String(r.email).trim().toLowerCase() : undefined,
        groupTitle,
        messageType,
        audioDataUrl: messageType === 'voice' ? audioDataUrl : undefined,
        durationSec: messageType === 'voice' ? durationSec : 1,
        transcript: transcript || 'Voice message recorded on ConnectLn.',
        createdAtIso: nowIso,
        read: false,
      }));

      // Write in chunks of 25 so 200-recipient missed-meeting blasts complete smoothly without saturating DB pool
      const CHUNK = 25;
      for (let i = 0; i < createdItems.length; i += CHUNK) {
        const slice = createdItems.slice(i, i + CHUNK);
        await Promise.allSettled(
          slice.map((item) => firebaseKvSetItem(VOICEMAIL_KV_MAP, itemKeyForId(item.id), item))
        );
      }
      return NextResponse.json({
        ok: true,
        count: createdItems.length,
        voicemails: createdItems,
      });
    }

    if (action === 'mark_read') {
      const id = String(body?.id || '').trim();
      const key = itemKeyForId(id);
      const existing = await firebaseKvGetItem<ConnectLnVoicemailItem>(VOICEMAIL_KV_MAP, key).catch(() => null);
      if (existing) {
        await firebaseKvSetItem(VOICEMAIL_KV_MAP, key, { ...existing, read: body?.read !== false });
      }
      return NextResponse.json({ ok: true, id });
    }

    if (action === 'edit') {
      const id = String(body?.id || '').trim();
      const newTranscript = String(body?.transcript || '')
        .replace(/^(?:https?:\/\/[^\s[\]]+?)?(?:\[\[)?VOICE\|\d+\|/i, '')
        .replace(/\|data:audio\/[^\]]*(\]\])?$/, '')
        .trim()
        .slice(0, 2000);
      const key = itemKeyForId(id);
      const existing = await firebaseKvGetItem<ConnectLnVoicemailItem>(VOICEMAIL_KV_MAP, key).catch(() => null);
      if (existing) {
        await firebaseKvSetItem(VOICEMAIL_KV_MAP, key, {
          ...existing,
          transcript: newTranscript || existing.transcript,
        });
      }
      return NextResponse.json({ ok: true, id, transcript: newTranscript });
    }

    if (action === 'delete') {
      const id = String(body?.id || '').trim();
      await firebaseKvDeleteItem(VOICEMAIL_KV_MAP, itemKeyForId(id)).catch(() => {});
      return NextResponse.json({ ok: true, deletedId: id });
    }

    return NextResponse.json(
      { ok: false, error: `Unsupported voicemail action "${action}".` },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Voicemail request failed' },
      { status: 500 }
    );
  }
}
