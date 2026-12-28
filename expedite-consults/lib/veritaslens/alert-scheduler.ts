import crypto from 'crypto';
import {
  formatPeriodicAlertMessage,
  sendResendEmail,
  sendTwilioSms,
} from '@/lib/veritaslens/alert-delivery';
import {
  AlertDeliveryLogEntry,
  AlertScope,
  isInsideQuietHours,
  loadAlertConfig,
  MAX_RECENT_SENT_IDS,
  saveAlertConfig,
  ScheduledAlertRecipient,
  withAlertConfigLock,
} from '@/lib/veritaslens/alert-store';
import { runLiveVeritasSync, VeritasSyncPayload } from '@/lib/veritaslens/sync-engine';

const SCOPE_LABELS: Record<AlertScope, string> = {
  all_breaking: 'Top breaking stories',
  fact_checks: 'Published fact-checks',
  blindspots: 'Coverage blindspots',
};

const MANUAL_TEST_COOLDOWN_MS = 20_000;

interface SelectedAlertItem {
  id: string;
  headline: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  leftPct?: number;
  centerPct?: number;
  rightPct?: number;
  subjectFocus?: string;
}

export interface DispatchRecipientResult {
  recipientId: string;
  label: string;
  status: 'sent' | 'skipped' | 'error' | 'dry_run';
  headline?: string;
  itemId?: string;
  channelsAttempted: Array<'sms' | 'email'>;
  note?: string;
}

export interface DispatchRunSummary {
  ok: boolean;
  trigger: 'scheduled' | 'manual_test' | 'manual_run';
  dryRun: boolean;
  checked: number;
  due: number;
  sent: number;
  skipped: number;
  errors: number;
  busy?: boolean;
  results: DispatchRecipientResult[];
  timestamp: string;
}

function selectAlertItemForScope(
  scope: AlertScope,
  syncData: VeritasSyncPayload,
  recentSentIds: string[],
  onlyWhenNew: boolean,
  force: boolean,
  lastSentHeadline?: string
): SelectedAlertItem | null {
  const recentSet = new Set(recentSentIds);

  const countWings = (c: VeritasSyncPayload['clusters'][number]): number => {
    const wings = new Set(
      c.articles.map((a) =>
        a.biasAlignment === 'Left' || a.biasAlignment === 'Lean_Left'
          ? 'left'
          : a.biasAlignment === 'Right' || a.biasAlignment === 'Lean_Right'
            ? 'right'
            : 'center'
      )
    );
    return wings.size;
  };

  const clusterKeyFor = (c: VeritasSyncPayload['clusters'][number]) =>
    `cluster:${c.id}:${c.representativeTitle.toLowerCase().slice(0, 60)}`;

  const pickCluster = (items: VeritasSyncPayload['clusters']): SelectedAlertItem | null => {
    if (items.length === 0) return null;
    const chosen =
      !force && onlyWhenNew
        ? items.find((c) => !recentSet.has(clusterKeyFor(c))) || items[0]
        : items[0];
    if (!chosen) return null;
    const primaryArt = chosen.articles[0];
    return {
      id: clusterKeyFor(chosen),
      headline: chosen.representativeTitle,
      summary: chosen.rawWireFactSummary || chosen.rawWireFact || chosen.asymmetryReason,
      sourceName: primaryArt?.outletName || chosen.rawWireSource || 'VeritasLens',
      sourceUrl: primaryArt?.url || chosen.groundTruthUrl,
      leftPct: chosen.leftCoveragePct,
      centerPct: chosen.centerCoveragePct,
      rightPct: chosen.rightCoveragePct,
    };
  };

  const pickFactCheck = (items: VeritasSyncPayload['factChecks']): SelectedAlertItem | null => {
    if (items.length === 0) return null;
    const lastMatch = lastSentHeadline
      ? syncData.factChecks.find((fc) => fc.title === lastSentHeadline)
      : undefined;
    const lastFocus = lastMatch?.subjectFocus;

    const unsent = items.filter(
      (fc) => !recentSet.has(`fc:${fc.id}:${fc.title.toLowerCase().slice(0, 60)}`)
    );
    const pool = !force && onlyWhenNew && unsent.length > 0 ? unsent : items;
    // Rotate subject focus so consecutive fact-check alerts don't repeat the same party/group
    const rotatedChoice =
      lastFocus ? pool.find((fc) => fc.subjectFocus && fc.subjectFocus !== lastFocus) : undefined;
    const chosen = rotatedChoice || pool[0];
    if (!chosen) return null;
    return {
      id: `fc:${chosen.id}:${chosen.title.toLowerCase().slice(0, 60)}`,
      headline: chosen.title,
      summary: `${chosen.ratingLabel}: ${chosen.summary}`,
      sourceName: chosen.sourceName,
      sourceUrl: chosen.url,
      subjectFocus: chosen.subjectFocus,
    };
  };

  if (scope === 'fact_checks') {
    return pickFactCheck(syncData.factChecks) || pickCluster(syncData.clusters);
  }

  if (scope === 'blindspots') {
    const blindspots = syncData.clusters.filter((c) => c.blindspotType !== 'Balanced');
    const pool =
      blindspots.length > 0
        ? blindspots
        : [...syncData.clusters].sort(
            (a, b) =>
              Math.abs(b.leftCoveragePct - b.rightCoveragePct) -
              Math.abs(a.leftCoveragePct - a.rightCoveragePct)
          );
    const ordered =
      !force && onlyWhenNew
        ? [...pool.filter((c) => !recentSet.has(clusterKeyFor(c))), ...pool]
        : pool;
    return pickCluster(ordered) || pickFactCheck(syncData.factChecks);
  }

  // all_breaking: prefer cross-spectrum stories covered by at least 2 bias wings
  const crossSpectrum = syncData.clusters.filter((c) => countWings(c) >= 2);
  const singleWing = syncData.clusters.filter((c) => countWings(c) < 2);
  const basePool = [...crossSpectrum, ...singleWing];
  const orderedClusters =
    !force && onlyWhenNew
      ? [...basePool.filter((c) => !recentSet.has(clusterKeyFor(c))), ...basePool]
      : basePool;
  return pickCluster(orderedClusters) || pickFactCheck(syncData.factChecks);
}

function isRecipientDue(recipient: ScheduledAlertRecipient, now: Date): boolean {
  if (!recipient.enabled) return false;
  if (isInsideQuietHours(recipient, now)) return false;
  if (!recipient.lastSentAt) return true;
  const lastMs = Date.parse(recipient.lastSentAt);
  if (!Number.isFinite(lastMs)) return true;
  return now.getTime() - lastMs >= recipient.intervalMinutes * 60_000;
}

let isDispatchInFlight = false;

export async function runScheduledAlertDispatch(options: {
  trigger: 'scheduled' | 'manual_test' | 'manual_run';
  recipientId?: string;
  force?: boolean;
  dryRun?: boolean;
}): Promise<DispatchRunSummary> {
  const timestamp = new Date().toISOString();
  const dryRun = Boolean(options.dryRun);
  const force = Boolean(options.force);

  if (isDispatchInFlight) {
    return {
      ok: true,
      trigger: options.trigger,
      dryRun,
      checked: 0,
      due: 0,
      sent: 0,
      skipped: 0,
      errors: 0,
      busy: true,
      results: [],
      timestamp,
    };
  }

  isDispatchInFlight = true;
  try {
    const now = new Date();
    const { config } = await loadAlertConfig();

    const targetRecipients =
      options.recipientId && force
        ? config.recipients.filter((r) => r.id === options.recipientId)
        : config.masterEnabled
          ? config.recipients.filter((r) => isRecipientDue(r, now))
          : [];

    if (options.recipientId && force && targetRecipients.length === 0) {
      return {
        ok: false,
        trigger: options.trigger,
        dryRun,
        checked: config.recipients.length,
        due: 0,
        sent: 0,
        skipped: 0,
        errors: 1,
        results: [
          {
            recipientId: options.recipientId,
            label: 'Unknown',
            status: 'error',
            channelsAttempted: [],
            note: 'Recipient not found.',
          },
        ],
        timestamp,
      };
    }

    if (targetRecipients.length === 0) {
      if (!dryRun) {
        await withAlertConfigLock(async () => {
          const latest = await loadAlertConfig();
          latest.config.lastSchedulerCheckAt = timestamp;
          await saveAlertConfig(latest.config);
        });
      }
      return {
        ok: true,
        trigger: options.trigger,
        dryRun,
        checked: config.recipients.length,
        due: 0,
        sent: 0,
        skipped: 0,
        errors: 0,
        results: [],
        timestamp,
      };
    }

    // Enforce 20s cooldown for manual test clicks unless dryRun
    const eligibleRecipients: ScheduledAlertRecipient[] = [];
    const results: DispatchRecipientResult[] = [];
    let skipped = 0;

    for (const r of targetRecipients) {
      if (force && options.trigger === 'manual_test' && !dryRun && r.lastManualTestAt) {
        const lastTestMs = Date.parse(r.lastManualTestAt);
        if (Number.isFinite(lastTestMs) && now.getTime() - lastTestMs < MANUAL_TEST_COOLDOWN_MS) {
          const waitSec = Math.ceil(
            (MANUAL_TEST_COOLDOWN_MS - (now.getTime() - lastTestMs)) / 1000
          );
          skipped += 1;
          results.push({
            recipientId: r.id,
            label: r.label,
            status: 'skipped',
            channelsAttempted: [],
            note: `Please wait ${waitSec}s before sending another test alert.`,
          });
          continue;
        }
      }
      eligibleRecipients.push(r);
    }

    if (eligibleRecipients.length === 0) {
      return {
        ok: true,
        trigger: options.trigger,
        dryRun,
        checked: config.recipients.length,
        due: targetRecipients.length,
        sent: 0,
        skipped,
        errors: 0,
        results,
        timestamp,
      };
    }

    // Fetch live news & fact-checks (reuses 3-min cache when available)
    const syncData = await runLiveVeritasSync({ maxCacheAgeMs: 180_000 });
    let sent = 0;
    let errors = 0;

    const updates: Array<{
      recipientId: string;
      status: 'sent' | 'skipped' | 'error';
      note: string;
      sentAt?: string;
      manualTestAt?: string;
      itemId?: string;
      headline?: string;
      logs: AlertDeliveryLogEntry[];
    }> = [];

    for (const r of eligibleRecipients) {
      const item = selectAlertItemForScope(
        r.scope,
        syncData,
        r.recentSentItemIds || [],
        r.onlyWhenNew,
        force,
        r.lastSentHeadline
      );

      if (!item) {
        skipped += 1;
        const note = 'No live stories available from feeds right now.';
        results.push({
          recipientId: r.id,
          label: r.label,
          status: 'skipped',
          channelsAttempted: [],
          note,
        });
        updates.push({
          recipientId: r.id,
          status: 'skipped',
          note,
          logs: [],
        });
        continue;
      }

      const alreadySent = (r.recentSentItemIds || []).includes(item.id);
      if (r.onlyWhenNew && !force && alreadySent) {
        skipped += 1;
        const note = 'No new unsent story since last alert.';
        results.push({
          recipientId: r.id,
          label: r.label,
          status: 'skipped',
          headline: item.headline,
          itemId: item.id,
          channelsAttempted: [],
          note,
        });
        updates.push({
          recipientId: r.id,
          status: 'skipped',
          note,
          logs: [],
        });
        continue;
      }

      const channelsAttempted: Array<'sms' | 'email'> = [];
      if ((r.channel === 'sms' || r.channel === 'both') && r.phone) channelsAttempted.push('sms');
      if ((r.channel === 'email' || r.channel === 'both') && r.email) channelsAttempted.push('email');

      if (dryRun) {
        results.push({
          recipientId: r.id,
          label: r.label,
          status: 'dry_run',
          headline: item.headline,
          itemId: item.id,
          channelsAttempted,
          note: 'Dry run: alert selected without sending.',
        });
        continue;
      }

      if (channelsAttempted.length === 0) {
        errors += 1;
        const note = 'No valid phone number or email address configured for this channel.';
        results.push({
          recipientId: r.id,
          label: r.label,
          status: 'error',
          channelsAttempted: [],
          note,
        });
        updates.push({
          recipientId: r.id,
          status: 'error',
          note,
          logs: [],
        });
        continue;
      }

      const formatted = formatPeriodicAlertMessage({
        headline: item.headline,
        summary: item.summary,
        sourceName: item.sourceName,
        sourceUrl: item.sourceUrl,
        leftPct: item.leftPct,
        centerPct: item.centerPct,
        rightPct: item.rightPct,
        scopeLabel: SCOPE_LABELS[r.scope] || 'News brief',
        intervalMinutes: r.intervalMinutes,
        isTest: options.trigger === 'manual_test',
      });

      const logs: AlertDeliveryLogEntry[] = [];
      const channelNotes: string[] = [];
      let anyOk = false;
      let anyErr = false;

      if (channelsAttempted.includes('sms') && r.phone) {
        const smsRes = await sendTwilioSms({
          to: r.phone,
          message: formatted.smsBody,
        });
        logs.push({
          id: `log-${crypto.randomUUID().slice(0, 8)}`,
          timestamp,
          recipientId: r.id,
          recipientLabel: r.label,
          channel: 'sms',
          to: smsRes.to || r.phone,
          trigger: options.trigger,
          headline: item.headline,
          status: smsRes.ok ? 'sent' : 'error',
          providerId: smsRes.providerId,
          note: smsRes.ok ? smsRes.status || 'queued' : smsRes.error,
        });
        if (smsRes.ok) {
          anyOk = true;
          channelNotes.push(`SMS sent${smsRes.providerId ? ` (${smsRes.providerId})` : ''}`);
        } else {
          anyErr = true;
          channelNotes.push(`SMS failed: ${smsRes.error}`);
        }
      }

      if (channelsAttempted.includes('email') && r.email) {
        const emailRes = await sendResendEmail({
          to: r.email,
          subject: formatted.emailSubject,
          headline: item.headline,
          summary: item.summary,
          sourceName: item.sourceName,
          sourceUrl: item.sourceUrl,
          leftPct: item.leftPct,
          centerPct: item.centerPct,
          rightPct: item.rightPct,
          message: formatted.emailText,
          badgeLabel: formatted.badgeLabel,
        });
        logs.push({
          id: `log-${crypto.randomUUID().slice(0, 8)}`,
          timestamp,
          recipientId: r.id,
          recipientLabel: r.label,
          channel: 'email',
          to: emailRes.to || r.email,
          trigger: options.trigger,
          headline: item.headline,
          status: emailRes.ok ? 'sent' : 'error',
          providerId: emailRes.providerId,
          note: emailRes.ok ? 'sent' : emailRes.error,
        });
        if (emailRes.ok) {
          anyOk = true;
          channelNotes.push(`Email sent${emailRes.providerId ? ` (${emailRes.providerId})` : ''}`);
        } else {
          anyErr = true;
          channelNotes.push(`Email failed: ${emailRes.error}`);
        }
      }

      const finalStatus: 'sent' | 'error' = anyOk ? 'sent' : 'error';
      if (anyOk) sent += 1;
      else errors += 1;

      const note = channelNotes.join(' · ') || (anyErr ? 'Delivery failed.' : 'Sent.');
      results.push({
        recipientId: r.id,
        label: r.label,
        status: finalStatus,
        headline: item.headline,
        itemId: item.id,
        channelsAttempted,
        note,
      });

      updates.push({
        recipientId: r.id,
        status: finalStatus,
        note,
        sentAt: anyOk && options.trigger !== 'manual_test' ? timestamp : anyOk ? r.lastSentAt : undefined,
        manualTestAt: options.trigger === 'manual_test' ? timestamp : undefined,
        itemId: anyOk && options.trigger !== 'manual_test' ? item.id : undefined,
        headline: anyOk ? item.headline : undefined,
        logs,
      });
    }

    if (!dryRun) {
      await withAlertConfigLock(async () => {
        const latest = await loadAlertConfig();
        latest.config.lastSchedulerCheckAt = timestamp;

        for (const upd of updates) {
          const idx = latest.config.recipients.findIndex((r) => r.id === upd.recipientId);
          if (idx >= 0) {
            const rec = latest.config.recipients[idx];
            rec.lastDeliveryStatus = upd.status;
            rec.lastDeliveryNote = upd.note;
            if (upd.manualTestAt) rec.lastManualTestAt = upd.manualTestAt;
            if (upd.sentAt) rec.lastSentAt = upd.sentAt;
            if (upd.headline) rec.lastSentHeadline = upd.headline;
            if (upd.itemId) {
              rec.lastSentItemId = upd.itemId;
              rec.recentSentItemIds = [
                upd.itemId,
                ...(rec.recentSentItemIds || []).filter((id) => id !== upd.itemId),
              ].slice(0, MAX_RECENT_SENT_IDS);
            }
            rec.updatedAt = timestamp;
          }
          if (upd.logs.length > 0) {
            latest.config.deliveryLog = [...upd.logs, ...latest.config.deliveryLog].slice(0, 50);
          }
        }

        await saveAlertConfig(latest.config);
      });
    }

    return {
      ok: true,
      trigger: options.trigger,
      dryRun,
      checked: config.recipients.length,
      due: targetRecipients.length,
      sent,
      skipped,
      errors,
      results,
      timestamp,
    };
  } catch (err: any) {
    console.error('[veritaslens/alert-scheduler] dispatch error:', err);
    return {
      ok: false,
      trigger: options.trigger,
      dryRun,
      checked: 0,
      due: 0,
      sent: 0,
      skipped: 0,
      errors: 1,
      results: [],
      timestamp,
    };
  } finally {
    isDispatchInFlight = false;
  }
}

export function ensureAlertSchedulerStarted(): void {
  const g = globalThis as typeof globalThis & {
    __veritaslensAlertSchedulerStarted?: boolean;
  };
  if (g.__veritaslensAlertSchedulerStarted) return;
  g.__veritaslensAlertSchedulerStarted = true;

  const initialTimer = setTimeout(() => {
    runScheduledAlertDispatch({ trigger: 'scheduled' }).catch((err) => {
      console.warn('[veritaslens/alert-scheduler] initial tick error:', err?.message);
    });
  }, 20_000);
  if (typeof initialTimer === 'object' && 'unref' in initialTimer) {
    initialTimer.unref();
  }

  const interval = setInterval(() => {
    runScheduledAlertDispatch({ trigger: 'scheduled' }).catch((err) => {
      console.warn('[veritaslens/alert-scheduler] interval tick error:', err?.message);
    });
  }, 60_000);
  if (typeof interval === 'object' && 'unref' in interval) {
    interval.unref();
  }
}
