'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';

type AlertScope = 'all_breaking' | 'fact_checks' | 'blindspots';
type AlertDeliveryChannel = 'sms' | 'email' | 'both';

interface RecipientItem {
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
  lastSentHeadline?: string;
  lastDeliveryStatus?: 'sent' | 'skipped' | 'error';
  lastDeliveryNote?: string;
  nextDueAt: string | null;
}

interface DeliveryLogItem {
  id: string;
  timestamp: string;
  recipientLabel: string;
  channel: 'sms' | 'email';
  to: string;
  trigger: 'scheduled' | 'manual_test' | 'manual_run';
  headline: string;
  status: 'sent' | 'skipped' | 'error';
  providerId?: string;
  note?: string;
}

interface ConfigApiResponse {
  ok: boolean;
  storageMode: 'persistent_volume' | 'local_file';
  authorized: boolean;
  pinProtected: boolean;
  envPinLocked: boolean;
  providers: {
    twilioConfigured: boolean;
    resendConfigured: boolean;
  };
  config: {
    masterEnabled: boolean;
    recipients: RecipientItem[];
    deliveryLog: DeliveryLogItem[];
    lastSchedulerCheckAt?: string;
    updatedAt: string;
  };
  error?: string;
}

const PIN_STORAGE_KEY = 'veritaslens_admin_pin';

const CADENCE_PRESETS: Array<{ value: number; label: string }> = [
  { value: 15, label: 'Every 15 minutes' },
  { value: 30, label: 'Every 30 minutes' },
  { value: 60, label: 'Hourly' },
  { value: 180, label: 'Every 3 hours' },
  { value: 360, label: 'Every 6 hours' },
  { value: 720, label: 'Every 12 hours' },
  { value: 1440, label: 'Daily' },
];

const SCOPE_OPTIONS: Array<{ value: AlertScope; label: string; hint: string }> = [
  { value: 'all_breaking', label: 'Top breaking stories', hint: 'Latest multi-outlet news brief' },
  { value: 'fact_checks', label: 'Published fact-checks', hint: 'AP, PolitiFact & FactCheck.org' },
  { value: 'blindspots', label: 'Coverage blindspots', hint: 'Stories covered unevenly by bias' },
];

function formatInterval(minutes: number): string {
  const preset = CADENCE_PRESETS.find((p) => p.value === minutes);
  if (preset) return preset.label;
  if (minutes % 1440 === 0) return `Every ${minutes / 1440} days`;
  if (minutes % 60 === 0) return `Every ${minutes / 60} hours`;
  return `Every ${minutes} min`;
}

function formatScopeLabel(scope: AlertScope): string {
  return SCOPE_OPTIONS.find((s) => s.value === scope)?.label || scope;
}

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${period}`;
}

function formatShortTime(iso?: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
  } catch {
    return 'America/New_York';
  }
}

interface PeriodicAlertsAdminProps {
  onCountChange?: (activeCount: number) => void;
}

interface FormState {
  label: string;
  channel: AlertDeliveryChannel;
  phone: string;
  email: string;
  cadencePreset: string; // preset number string or 'custom'
  customMinutes: string;
  scope: AlertScope;
  onlyWhenNew: boolean;
  quietHoursEnabled: boolean;
  quietStartHour: number;
  quietEndHour: number;
  timeZone: string;
}

function createEmptyForm(): FormState {
  return {
    label: '',
    channel: 'sms',
    phone: '',
    email: '',
    cadencePreset: '60',
    customMinutes: '90',
    scope: 'all_breaking',
    onlyWhenNew: true,
    quietHoursEnabled: false,
    quietStartHour: 22,
    quietEndHour: 7,
    timeZone: getBrowserTimeZone(),
  };
}

export const PeriodicAlertsAdmin: React.FC<PeriodicAlertsAdminProps> = ({ onCountChange }) => {
  const [data, setData] = useState<ConfigApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [adminPin, setAdminPin] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [showPinEditor, setShowPinEditor] = useState<boolean>(false);
  const [newPinValue, setNewPinValue] = useState<string>('');

  const [showForm, setShowForm] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => createEmptyForm());
  const [showLog, setShowLog] = useState<boolean>(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PIN_STORAGE_KEY);
      if (saved) setAdminPin(saved);
    } catch {
      // Ignore sessionStorage errors
    }
  }, []);

  const buildHeaders = useCallback(
    (pinOverride?: string): Record<string, string> => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const pin = pinOverride !== undefined ? pinOverride : adminPin;
      if (pin) headers['x-veritaslens-admin-pin'] = pin;
      return headers;
    },
    [adminPin]
  );

  const syncCount = useCallback(
    (resp: ConfigApiResponse) => {
      if (!onCountChange) return;
      const active = resp.config.masterEnabled
        ? resp.config.recipients.filter((r) => r.enabled).length
        : 0;
      onCountChange(active);
    },
    [onCountChange]
  );

  const applyConfigResponse = useCallback(
    (json: ConfigApiResponse) => {
      setData((prev) => ({
        ...json,
        providers: json.providers ?? prev?.providers ?? {
          twilioConfigured: false,
          resendConfigured: false,
        },
      }));
      syncCount(json);
    },
    [syncCount]
  );

  const loadConfig = useCallback(
    async (pinOverride?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/veritaslens/alerts/config', {
          cache: 'no-store',
          headers: buildHeaders(pinOverride),
        });
        const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `Failed to load settings (HTTP ${res.status}).`);
        }
        applyConfigResponse(json);
        return json;
      } catch (err: any) {
        setError(err?.message || 'Could not load scheduled alert settings.');
        return null;
      } finally {
        setLoading(false);
      }
    },
    [buildHeaders, applyConfigResponse]
  );

  useEffect(() => {
    let initialPin = '';
    try {
      initialPin = sessionStorage.getItem(PIN_STORAGE_KEY) || '';
    } catch {
      initialPin = '';
    }
    loadConfig(initialPin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.trim();
    if (!cleaned) {
      setError('Enter the admin passcode to unlock.');
      return;
    }
    setNotice(null);
    const json = await loadConfig(cleaned);
    if (json?.authorized) {
      setAdminPin(cleaned);
      setPinInput('');
      try {
        sessionStorage.setItem(PIN_STORAGE_KEY, cleaned);
      } catch {
        // Ignore storage error
      }
      setNotice('Admin controls unlocked for this session.');
    } else if (json) {
      setError('Incorrect passcode. Please try again.');
    }
  };

  const handleToggleMaster = async () => {
    if (!data) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const next = !data.config.masterEnabled;
      const res = await fetch('/api/veritaslens/alerts/config', {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ masterEnabled: next }),
      });
      const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || `Update failed (HTTP ${res.status}).`);
      applyConfigResponse(json);
      setNotice(next ? 'Periodic alerts resumed.' : 'Periodic alerts paused globally.');
    } catch (err: any) {
      setError(err?.message || 'Could not update schedule status.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePin = async (pinToSet: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/veritaslens/alerts/config', {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ setAdminPin: pinToSet }),
      });
      const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || `Passcode update failed (HTTP ${res.status}).`);
      applyConfigResponse(json);
      setAdminPin(pinToSet);
      setNewPinValue('');
      setShowPinEditor(false);
      try {
        if (pinToSet) sessionStorage.setItem(PIN_STORAGE_KEY, pinToSet);
        else sessionStorage.removeItem(PIN_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      setNotice(pinToSet ? 'Admin passcode saved.' : 'Admin passcode removed.');
    } catch (err: any) {
      setError(err?.message || 'Could not update admin passcode.');
    } finally {
      setBusy(false);
    }
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setShowForm(true);
    setError(null);
    setNotice(null);
  };

  const openEditForm = (rec: RecipientItem) => {
    const isPreset = CADENCE_PRESETS.some((p) => p.value === rec.intervalMinutes);
    setEditingId(rec.id);
    setForm({
      label: rec.label,
      channel: rec.channel,
      phone: rec.phone || '',
      email: rec.email || '',
      cadencePreset: isPreset ? String(rec.intervalMinutes) : 'custom',
      customMinutes: String(rec.intervalMinutes),
      scope: rec.scope,
      onlyWhenNew: rec.onlyWhenNew,
      quietHoursEnabled: rec.quietHoursEnabled,
      quietStartHour: rec.quietStartHour,
      quietEndHour: rec.quietEndHour,
      timeZone: rec.timeZone || getBrowserTimeZone(),
    });
    setShowForm(true);
    setError(null);
    setNotice(null);
  };

  const handleSaveRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const intervalMinutes =
      form.cadencePreset === 'custom'
        ? Number.parseInt(form.customMinutes, 10)
        : Number.parseInt(form.cadencePreset, 10);

    if (!form.label.trim()) {
      setError('Enter a name or label for this recipient.');
      return;
    }
    if ((form.channel === 'sms' || form.channel === 'both') && !form.phone.trim()) {
      setError('Enter a phone number for SMS alerts.');
      return;
    }
    if ((form.channel === 'email' || form.channel === 'both') && !form.email.trim()) {
      setError('Enter an email address for email alerts.');
      return;
    }
    if (!Number.isFinite(intervalMinutes) || intervalMinutes < 15 || intervalMinutes > 10080) {
      setError('Interval must be between 15 minutes and 10,080 minutes (7 days).');
      return;
    }

    setBusy(true);
    try {
      const payload = {
        ...(editingId ? { recipientId: editingId } : {}),
        label: form.label.trim(),
        channel: form.channel,
        phone: form.phone.trim(),
        email: form.email.trim(),
        intervalMinutes,
        scope: form.scope,
        onlyWhenNew: form.onlyWhenNew,
        quietHoursEnabled: form.quietHoursEnabled,
        quietStartHour: form.quietStartHour,
        quietEndHour: form.quietEndHour,
        timeZone: form.timeZone.trim() || getBrowserTimeZone(),
      };

      const res = await fetch('/api/veritaslens/alerts/config', {
        method: editingId ? 'PATCH' : 'POST',
        headers: buildHeaders(),
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Could not save recipient (HTTP ${res.status}).`);
      }

      applyConfigResponse(json);
      setShowForm(false);
      setEditingId(null);
      setNotice(editingId ? 'Recipient schedule updated.' : 'Recipient added to periodic alerts.');
    } catch (err: any) {
      setError(err?.message || 'Unable to save recipient.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleRecipient = async (rec: RecipientItem) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/veritaslens/alerts/config', {
        method: 'PATCH',
        headers: buildHeaders(),
        body: JSON.stringify({ recipientId: rec.id, enabled: !rec.enabled }),
      });
      const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || `Update failed (HTTP ${res.status}).`);
      applyConfigResponse(json);
      setNotice(!rec.enabled ? `${rec.label} resumed.` : `${rec.label} paused.`);
    } catch (err: any) {
      setError(err?.message || 'Could not update recipient status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRecipient = async (rec: RecipientItem) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/veritaslens/alerts/config?id=${encodeURIComponent(rec.id)}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });
      const json = (await res.json().catch(() => ({}))) as ConfigApiResponse;
      if (!res.ok || !json.ok) throw new Error(json.error || `Delete failed (HTTP ${res.status}).`);
      applyConfigResponse(json);
      if (editingId === rec.id) {
        setShowForm(false);
        setEditingId(null);
      }
      setNotice(`Removed ${rec.label} from scheduled alerts.`);
    } catch (err: any) {
      setError(err?.message || 'Could not remove recipient.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestRecipient = async (rec: RecipientItem) => {
    setTestingId(rec.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/veritaslens/alerts/dispatch', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ action: 'test_recipient', recipientId: rec.id }),
      });
      const json = await res.json().catch(() => ({}));
      const r = json.results?.[0];
      if (!res.ok || !json.ok) {
        throw new Error(json.error || r?.note || `Test alert failed (HTTP ${res.status}).`);
      }
      if (r?.status === 'sent') {
        setNotice(`Test alert sent to ${rec.label}: ${r.note || 'Delivered.'}`);
      } else if (r?.status === 'skipped') {
        setNotice(r.note || 'Test skipped.');
      } else {
        setError(r?.note || 'Test alert could not be delivered.');
      }
      await loadConfig();
    } catch (err: any) {
      setError(err?.message || 'Could not send test alert.');
    } finally {
      setTestingId(null);
    }
  };

  const handleRunDueCheck = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/veritaslens/alerts/dispatch', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ action: 'scheduled', manual: true }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `Dispatch check failed (HTTP ${res.status}).`);
      }
      setNotice(
        `Checked ${json.checked ?? 0} recipient(s): ${json.due ?? 0} due, ${json.sent ?? 0} sent, ${json.skipped ?? 0} skipped${json.errors ? `, ${json.errors} error(s)` : ''}.`
      );
      await loadConfig();
    } catch (err: any) {
      setError(err?.message || 'Could not run due alert check.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-10 text-center space-y-2 text-[var(--vl-muted)]">
        <Loader2 className="w-5 h-5 mx-auto animate-spin text-[var(--vl-primary)]" />
        <p className="text-xs">Loading scheduled alert settings...</p>
      </div>
    );
  }

  if (data?.pinProtected && !data.authorized) {
    return (
      <div className="vl-surface-2 rounded-xl p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-[var(--vl-primary)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-[var(--vl-fg)]">Admin passcode required</h4>
            <p className="text-xs text-[var(--vl-muted)] leading-relaxed">
              Phone numbers and email addresses are masked until you unlock. {data.config.recipients.length}{' '}
              recipient(s) currently configured.
            </p>
          </div>
        </div>

        <form onSubmit={handleUnlock} className="flex flex-wrap items-center gap-2">
          <input
            type="password"
            placeholder="Enter admin passcode"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="flex-1 min-w-[180px] vl-surface rounded-lg px-3 py-2 text-sm focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            Unlock
          </button>
        </form>

        {error && (
          <div className="p-2.5 rounded-lg vl-badge-bad text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }

  const recipients = data?.config.recipients || [];
  const deliveryLog = data?.config.deliveryLog || [];
  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="space-y-4">
      {/* Status & Master Controls */}
      <div className="vl-surface-2 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleMaster}
              disabled={busy}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 cursor-pointer transition ${
                data?.config.masterEnabled ? 'vl-badge-ok' : 'vl-badge-warn'
              }`}
            >
              {data?.config.masterEnabled ? (
                <>
                  <Play className="w-3 h-3" />
                  <span>Periodic alerts active</span>
                </>
              ) : (
                <>
                  <Pause className="w-3 h-3" />
                  <span>All alerts paused</span>
                </>
              )}
            </button>

            <span
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                data?.providers?.twilioConfigured ? 'vl-badge-neutral' : 'vl-badge-warn'
              }`}
            >
              {data?.providers?.twilioConfigured ? 'Twilio SMS ready' : 'Twilio SMS missing'}
            </span>

            <span
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                data?.providers?.resendConfigured ? 'vl-badge-neutral' : 'vl-badge-warn'
              }`}
            >
              {data?.providers?.resendConfigured ? 'Resend Email ready' : 'Resend Email missing'}
            </span>

            <span className="px-2.5 py-1 rounded-md text-[11px] font-medium vl-badge-neutral">
              {data?.storageMode === 'persistent_volume' ? 'Persistent volume' : 'Local storage'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--vl-border)]">
          <div className="text-[11px] text-[var(--vl-muted)]">
            Scheduler checks every minute on server
            {data?.config.lastSchedulerCheckAt
              ? ` · Last check: ${formatShortTime(data.config.lastSchedulerCheckAt)}`
              : ''}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!data?.envPinLocked && (
              <button
                type="button"
                onClick={() => setShowPinEditor(!showPinEditor)}
                className="px-2.5 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span>{data?.pinProtected ? 'Change passcode' : 'Passcode'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRunDueCheck}
              disabled={busy}
              className="px-2.5 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${busy ? 'animate-spin' : ''}`} />
              <span>Run due check</span>
            </button>
            <button
              type="button"
              onClick={openAddForm}
              disabled={busy}
              className="px-3 py-1.5 vl-btn-primary border rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add recipient</span>
            </button>
          </div>
        </div>

        {showPinEditor && !data?.envPinLocked && (
          <div className="pt-3 border-t border-[var(--vl-border)] space-y-2">
            <label className="text-xs font-medium text-[var(--vl-fg)] block">
              Optional admin passcode (protects editing and masks phone numbers)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                placeholder="New passcode (4-64 chars)"
                value={newPinValue}
                onChange={(e) => setNewPinValue(e.target.value)}
                className="flex-1 min-w-[160px] vl-surface rounded-lg px-3 py-1.5 text-xs focus:outline-none"
              />
              <button
                type="button"
                disabled={busy || newPinValue.trim().length < 4}
                onClick={() => handleSavePin(newPinValue.trim())}
                className="px-3 py-1.5 vl-btn-primary border rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Save passcode
              </button>
              {data?.pinProtected && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSavePin('')}
                  className="px-3 py-1.5 vl-btn-secondary border rounded-lg text-xs font-medium cursor-pointer"
                >
                  Remove passcode
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div className="p-2.5 rounded-lg vl-badge-ok text-xs flex items-start gap-2">
          <Check className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="p-2.5 rounded-lg vl-badge-bad text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Add / Edit Recipient Form */}
      {showForm && (
        <form onSubmit={handleSaveRecipient} className="vl-surface-2 rounded-xl p-4 space-y-3 border border-[var(--vl-border)]">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[var(--vl-fg)]">
              {editingId ? 'Edit scheduled recipient' : 'Add scheduled recipient'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="text-xs text-[var(--vl-muted)] hover:text-[var(--vl-fg)] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                Recipient label
              </label>
              <input
                type="text"
                placeholder="News Desk Lead"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                Delivery channel
              </label>
              <select
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value as AlertDeliveryChannel })}
                className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
              >
                <option value="sms">SMS (Twilio)</option>
                <option value="email">Email (Resend)</option>
                <option value="both">SMS + Email</option>
              </select>
            </div>

            {(form.channel === 'sms' || form.channel === 'both') && (
              <div>
                <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                  Phone number
                </label>
                <input
                  type="tel"
                  placeholder="+1 (555) 123-4567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
                />
              </div>
            )}

            {(form.channel === 'email' || form.channel === 'both') && (
              <div>
                <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  placeholder="editor@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                Schedule frequency
              </label>
              <select
                value={form.cadencePreset}
                onChange={(e) => setForm({ ...form, cadencePreset: e.target.value })}
                className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
              >
                {CADENCE_PRESETS.map((p) => (
                  <option key={p.value} value={String(p.value)}>
                    {p.label}
                  </option>
                ))}
                <option value="custom">Custom interval (minutes)</option>
              </select>
              {form.cadencePreset === 'custom' && (
                <input
                  type="number"
                  min={15}
                  max={10080}
                  value={form.customMinutes}
                  onChange={(e) => setForm({ ...form, customMinutes: e.target.value })}
                  placeholder="Minutes (15 - 10080)"
                  className="mt-2 w-full vl-surface rounded-lg px-3 py-1.5 text-xs focus:outline-none"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1">
                Alert topics
              </label>
              <select
                value={form.scope}
                onChange={(e) => setForm({ ...form, scope: e.target.value as AlertScope })}
                className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
              >
                {SCOPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-xs text-[var(--vl-fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.onlyWhenNew}
                onChange={(e) => setForm({ ...form, onlyWhenNew: e.target.checked })}
                className="rounded border-[var(--vl-border)]"
              />
              <span>Only send when a new story appears (prevents repeat alerts)</span>
            </label>

            <label className="flex items-center gap-2 text-xs text-[var(--vl-fg)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.quietHoursEnabled}
                onChange={(e) => setForm({ ...form, quietHoursEnabled: e.target.checked })}
                className="rounded border-[var(--vl-border)]"
              />
              <span>Pause during quiet hours</span>
            </label>

            {form.quietHoursEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pl-5 pt-1">
                <div>
                  <label className="text-[11px] text-[var(--vl-muted)] block mb-1">Start hour</label>
                  <select
                    value={form.quietStartHour}
                    onChange={(e) => setForm({ ...form, quietStartHour: Number(e.target.value) })}
                    className="w-full vl-surface rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  >
                    {hours.map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[var(--vl-muted)] block mb-1">End hour</label>
                  <select
                    value={form.quietEndHour}
                    onChange={(e) => setForm({ ...form, quietEndHour: Number(e.target.value) })}
                    className="w-full vl-surface rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  >
                    {hours.map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-[var(--vl-muted)] block mb-1">Time zone</label>
                  <input
                    type="text"
                    value={form.timeZone}
                    onChange={(e) => setForm({ ...form, timeZone: e.target.value })}
                    placeholder="America/New_York"
                    className="w-full vl-surface rounded-lg px-2 py-1.5 text-xs focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--vl-border)]">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
              className="px-3.5 py-2 vl-btn-secondary border rounded-lg text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editingId ? 'Save changes' : 'Save schedule'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Recipients List */}
      <div className="space-y-2.5">
        {recipients.length === 0 ? (
          <div className="vl-surface-2 rounded-xl p-6 text-center space-y-2">
            <Clock className="w-5 h-5 mx-auto text-[var(--vl-muted)]" />
            <p className="text-sm font-medium text-[var(--vl-fg)]">No scheduled recipients yet</p>
            <p className="text-xs text-[var(--vl-muted)] max-w-sm mx-auto">
              Add a phone number or email address so VeritasLens sends periodic news briefs and fact-checks automatically.
            </p>
          </div>
        ) : (
          recipients.map((rec) => {
            const isTesting = testingId === rec.id;
            return (
              <div key={rec.id} className="vl-surface rounded-xl p-3.5 space-y-2.5 border border-[var(--vl-border)]">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--vl-fg)]">{rec.label}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10.5px] font-medium ${
                          rec.enabled && data?.config.masterEnabled ? 'vl-badge-ok' : 'vl-badge-neutral'
                        }`}
                      >
                        {!data?.config.masterEnabled
                          ? 'Paused (global)'
                          : rec.enabled
                            ? 'Active'
                            : 'Paused'}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10.5px] font-medium vl-badge-neutral">
                        {formatInterval(rec.intervalMinutes)}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10.5px] font-medium vl-badge-neutral">
                        {formatScopeLabel(rec.scope)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--vl-muted)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      {rec.phone && <span>SMS: {rec.phone}</span>}
                      {rec.email && <span>Email: {rec.email}</span>}
                      {rec.quietHoursEnabled && (
                        <span>
                          Quiet {formatHour(rec.quietStartHour)}–{formatHour(rec.quietEndHour)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRecipient(rec)}
                      disabled={busy}
                      className="px-2.5 py-1 vl-btn-secondary border rounded-md text-[11px] font-medium cursor-pointer"
                    >
                      {rec.enabled ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(rec)}
                      disabled={busy}
                      className="p-1.5 vl-btn-secondary border rounded-md cursor-pointer"
                      title="Edit recipient"
                      aria-label={`Edit ${rec.label}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestRecipient(rec)}
                      disabled={isTesting || busy}
                      className="px-2.5 py-1 vl-btn-primary border rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {isTesting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                      <span>{isTesting ? 'Sending...' : 'Send test now'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipient(rec)}
                      disabled={busy}
                      className="p-1.5 vl-btn-secondary border rounded-md cursor-pointer hover:text-[var(--vl-bad)]"
                      title="Delete recipient"
                      aria-label={`Delete ${rec.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-[var(--vl-muted)] pt-2 border-t border-[var(--vl-border)] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Last sent: <strong className="text-[var(--vl-fg)] font-medium">{formatShortTime(rec.lastSentAt)}</strong>
                    {rec.lastDeliveryNote ? ` · ${rec.lastDeliveryNote}` : ''}
                  </span>
                  {rec.nextDueAt && (
                    <span>
                      Next due: <strong className="text-[var(--vl-fg)] font-medium">{formatShortTime(rec.nextDueAt)}</strong>
                    </span>
                  )}
                </div>
                {rec.lastSentHeadline && (
                  <div className="text-[11px] text-[var(--vl-muted)] truncate">
                    Latest brief: &ldquo;{rec.lastSentHeadline}&rdquo;
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Collapsible Delivery Log */}
      {deliveryLog.length > 0 && (
        <div className="vl-surface-2 rounded-xl overflow-hidden border border-[var(--vl-border)]">
          <button
            type="button"
            onClick={() => setShowLog(!showLog)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--vl-fg)] cursor-pointer hover:bg-[var(--vl-surface)] transition"
          >
            <span>Recent delivery log ({deliveryLog.length})</span>
            {showLog ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showLog && (
            <div className="divide-y divide-[var(--vl-border)] max-h-56 overflow-y-auto border-t border-[var(--vl-border)]">
              {deliveryLog.map((entry) => (
                <div key={entry.id} className="px-4 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded font-medium ${
                          entry.status === 'sent'
                            ? 'vl-badge-ok'
                            : entry.status === 'error'
                              ? 'vl-badge-bad'
                              : 'vl-badge-neutral'
                        }`}
                      >
                        {entry.status}
                      </span>
                      <span className="font-semibold text-[var(--vl-fg)]">{entry.recipientLabel}</span>
                      <span className="text-[var(--vl-muted)]">
                        ({entry.channel.toUpperCase()} · {entry.to})
                      </span>
                    </div>
                    <div className="text-[var(--vl-muted)] truncate">{entry.headline}</div>
                    {entry.note && <div className="text-[var(--vl-muted)] truncate">{entry.note}</div>}
                  </div>
                  <div className="text-[var(--vl-muted)] shrink-0">{formatShortTime(entry.timestamp)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
