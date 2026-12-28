'use client';

import React, { useState, useEffect } from 'react';
import { NewsCluster } from '@/lib/veritaslens/types';
import {
  Smartphone,
  Send,
  Bell,
  Mail,
  Check,
  Copy,
  X,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';

import { PeriodicAlertsAdmin } from './PeriodicAlertsAdmin';

export type MobileAlertTab = 'schedule' | 'sms' | 'email' | 'whatsapp' | 'telegram' | 'push';

interface MobileAlertModalProps {
  cluster?: NewsCluster | null;
  isOpen: boolean;
  onClose: () => void;
  customTitle?: string;
  customBody?: string;
  sourceUrl?: string;
  sourceName?: string;
  initialTab?: MobileAlertTab;
  onScheduledCountChange?: (count: number) => void;
}

const PORTAL_URL = 'https://expedite-consults-production.up.railway.app/veritaslens';

export const MobileAlertModal: React.FC<MobileAlertModalProps> = ({
  cluster,
  isOpen,
  onClose,
  customTitle,
  customBody,
  sourceUrl,
  sourceName,
  initialTab = 'sms',
  onScheduledCountChange,
}) => {
  const [selectedChannel, setSelectedChannel] = useState<MobileAlertTab>(initialTab);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const [emailAddress, setEmailAddress] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [editableMessage, setEditableMessage] = useState<string>('');
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [sendSuccess, setSendSuccess] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<string | null>(null);

  const headline = customTitle || cluster?.representativeTitle || 'VeritasLens Live News Brief';
  const summary =
    customBody ||
    cluster?.rawWireFact ||
    cluster?.rawWireFactSummary ||
    'Read the latest verified reporting and coverage comparison on VeritasLens.';
  const leftPct = cluster?.leftCoveragePct;
  const centerPct = cluster?.centerCoveragePct;
  const rightPct = cluster?.rightCoveragePct;
  const hasSplit =
    typeof leftPct === 'number' && typeof centerPct === 'number' && typeof rightPct === 'number';
  const primaryArticle = cluster?.articles?.[0];
  const resolvedSourceName = sourceName || primaryArticle?.outletName || cluster?.rawWireSource || '';
  const resolvedSourceUrl =
    sourceUrl || primaryArticle?.url || cluster?.groundTruthUrl || PORTAL_URL;

  const buildDefaultMessage = (ch: typeof selectedChannel) => {
    const splitLine = hasSplit ? `Coverage: Left ${leftPct}% · Center ${centerPct}% · Right ${rightPct}%` : '';
    if (ch === 'sms') {
      return [
        `VeritasLens Brief: ${headline.slice(0, 110)}`,
        splitLine,
        summary.slice(0, 150),
        resolvedSourceName ? `Source (${resolvedSourceName}): ${resolvedSourceUrl}` : resolvedSourceUrl,
      ]
        .filter(Boolean)
        .join('\n');
    }
    return [
      headline,
      splitLine,
      '',
      summary,
      '',
      resolvedSourceName ? `Source (${resolvedSourceName}): ${resolvedSourceUrl}` : `Source: ${resolvedSourceUrl}`,
      `Open VeritasLens: ${PORTAL_URL}`,
    ]
      .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
      .join('\n');
  };

  useEffect(() => {
    if (isOpen) {
      setSelectedChannel(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen || selectedChannel === 'schedule') return;
    setEditableMessage(buildDefaultMessage(selectedChannel));
    setEmailSubject(`VeritasLens Brief: ${headline.slice(0, 90)}`);
    setSendSuccess(null);
    setSendError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, selectedChannel, headline, summary, resolvedSourceUrl]);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(editableMessage).catch(() => {});
    setCopiedSuccess(true);
    setTimeout(() => setCopiedSuccess(false), 2500);
  };

  const handleSendTwilioSms = async () => {
    setSendError(null);
    setSendSuccess(null);
    if (!phoneNumber.trim()) {
      setSendError('Enter a recipient phone number (e.g. +1 555 123 4567).');
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch('/api/veritaslens/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'sms',
          to: phoneNumber.trim(),
          headline,
          summary,
          sourceName: resolvedSourceName,
          sourceUrl: resolvedSourceUrl,
          leftPct,
          centerPct,
          rightPct,
          message: editableMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setSendError(data.error || `Could not send SMS (HTTP ${res.status}).`);
        return;
      }
      setSendSuccess(`Sent via Twilio to ${data.to}${data.sid ? ` (SID: ${data.sid})` : ''}.`);
    } catch (err: any) {
      setSendError(err?.message || 'Network error while sending SMS.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSendResendEmail = async () => {
    setSendError(null);
    setSendSuccess(null);
    if (!emailAddress.trim()) {
      setSendError('Enter a recipient email address (e.g. name@example.com).');
      return;
    }

    setIsSending(true);
    try {
      const res = await fetch('/api/veritaslens/alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: 'email',
          to: emailAddress.trim(),
          subject: emailSubject.trim() || `VeritasLens Brief: ${headline}`,
          headline,
          summary,
          sourceName: resolvedSourceName,
          sourceUrl: resolvedSourceUrl,
          leftPct,
          centerPct,
          rightPct,
          message: editableMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setSendError(data.error || `Could not send email (HTTP ${res.status}).`);
        return;
      }
      setSendSuccess(`Sent via Resend to ${data.to}${data.id ? ` (ID: ${data.id})` : ''}.`);
    } catch (err: any) {
      setSendError(err?.message || 'Network error while sending email.');
    } finally {
      setIsSending(false);
    }
  };

  const handleOpenExternalApp = () => {
    const cleanPhone = phoneNumber.replace(/[^0-9+]/g, '');
    if (selectedChannel === 'sms') {
      const smsUrl = cleanPhone
        ? `sms:${cleanPhone}?&body=${encodeURIComponent(editableMessage)}`
        : `sms:?&body=${encodeURIComponent(editableMessage)}`;
      window.open(smsUrl, '_blank');
    } else if (selectedChannel === 'whatsapp') {
      const waUrl = cleanPhone
        ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(editableMessage)}`
        : `https://api.whatsapp.com/send?text=${encodeURIComponent(editableMessage)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setSendSuccess('Opened WhatsApp with the message ready to send.');
    } else if (selectedChannel === 'telegram') {
      const tgUrl = `https://t.me/share/url?url=${encodeURIComponent(PORTAL_URL)}&text=${encodeURIComponent(editableMessage)}`;
      window.open(tgUrl, '_blank', 'noopener,noreferrer');
      setSendSuccess('Opened Telegram with the message ready to share.');
    }
  };

  const handleEnableWebPush = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPushStatus('Browser notifications are not supported in this browser.');
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification('VeritasLens News Brief', {
          body: headline.slice(0, 120),
        });
        setPushStatus('Browser notifications enabled. Test alert sent.');
      } else {
        setPushStatus('Notification permission was declined in your browser settings.');
      }
    } catch (e: any) {
      setPushStatus(`Notification error: ${e.message}`);
    }
  };

  const tabs: Array<{ id: MobileAlertTab; label: string }> =
    initialTab === 'schedule'
      ? [
          { id: 'schedule', label: 'Scheduled (Admin)' },
          { id: 'sms', label: 'SMS (Twilio)' },
          { id: 'email', label: 'Email (Resend)' },
          { id: 'whatsapp', label: 'WhatsApp' },
          { id: 'telegram', label: 'Telegram' },
          { id: 'push', label: 'Browser Push' },
        ]
      : [
          { id: 'sms', label: 'SMS (Twilio)' },
          { id: 'email', label: 'Email (Resend)' },
          { id: 'schedule', label: 'Scheduled (Admin)' },
          { id: 'whatsapp', label: 'WhatsApp' },
          { id: 'telegram', label: 'Telegram' },
          { id: 'push', label: 'Browser Push' },
        ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[99999] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Send News Alert"
        className={`vl-surface rounded-2xl w-full p-6 shadow-xl space-y-4 max-h-[92vh] flex flex-col ${
          selectedChannel === 'schedule' ? 'max-w-2xl' : 'max-w-xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--vl-border)] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg vl-badge-neutral text-[var(--vl-primary)]">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="vl-display text-lg font-semibold text-[var(--vl-fg)] leading-tight">
                Send News Alert
              </h3>
              <p className="text-xs text-[var(--vl-muted)]">
                Deliver directly via Twilio SMS, Resend email, or messaging apps.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg vl-btn-secondary border cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Channel Switcher */}
        <div className="flex flex-wrap items-center gap-1 vl-surface-2 p-1 rounded-xl shrink-0">
          {tabs.map((tab) => {
            const active = selectedChannel === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedChannel(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11.5px] transition cursor-pointer border whitespace-nowrap ${
                  active
                    ? 'vl-btn-primary font-semibold'
                    : 'border-transparent text-[var(--vl-muted)] hover:text-[var(--vl-fg)] font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="space-y-3 flex-1 overflow-y-auto pr-1">
          {selectedChannel === 'schedule' ? (
            <PeriodicAlertsAdmin onCountChange={onScheduledCountChange} />
          ) : (
            <>
              {selectedChannel === 'sms' && (
            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1.5">
                Recipient phone number
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 123-4567"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full vl-surface rounded-lg px-3 py-2 text-sm focus:outline-none"
              />
            </div>
          )}

          {selectedChannel === 'email' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1.5">
                  Recipient email address
                </label>
                <input
                  type="email"
                  placeholder="reader@example.com"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  className="w-full vl-surface rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full vl-surface rounded-lg px-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </div>
          )}

          {(selectedChannel === 'whatsapp' || selectedChannel === 'telegram') && (
            <div>
              <label className="text-xs font-semibold text-[var(--vl-fg)] block mb-1.5">
                Phone number (optional)
              </label>
              <input
                type="tel"
                placeholder="+1 (555) 123-4567 (leave blank to pick a contact)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full vl-surface rounded-lg px-3 py-2 text-sm focus:outline-none"
              />
            </div>
          )}

          {selectedChannel === 'push' ? (
            <div className="vl-surface-2 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-[var(--vl-fg)]">
                <Bell className="w-4 h-4 text-[var(--vl-primary)]" />
                <span className="text-xs font-semibold">Desktop &amp; mobile browser alerts</span>
              </div>
              <p className="text-xs text-[var(--vl-muted)] leading-relaxed">
                Receive a browser notification when you trigger a test or follow a live brief.
              </p>
              <button
                onClick={handleEnableWebPush}
                className="w-full py-2 px-4 vl-btn-primary border font-semibold text-xs rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable browser notifications</span>
              </button>
              {pushStatus && (
                <div className="p-2.5 rounded-lg vl-badge-neutral text-xs">{pushStatus}</div>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[var(--vl-muted)]">
                <span className="font-medium text-[var(--vl-fg)]">Message (editable)</span>
                <span>{editableMessage.length} chars</span>
              </div>
              <textarea
                value={editableMessage}
                onChange={(e) => setEditableMessage(e.target.value)}
                rows={6}
                className="w-full vl-surface rounded-lg p-3 text-xs leading-relaxed resize-y focus:outline-none"
              />
            </div>
          )}

          {sendSuccess && (
            <div className="p-2.5 rounded-lg vl-badge-ok text-xs flex items-start gap-2">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sendSuccess}</span>
            </div>
          )}

          {sendError && (
            <div className="p-2.5 rounded-lg vl-badge-bad text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{sendError}</span>
            </div>
          )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {selectedChannel !== 'schedule' && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--vl-border)] shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3.5 py-2 vl-btn-secondary border rounded-lg text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              {copiedSuccess ? <Check className="w-3.5 h-3.5 text-[var(--vl-ok)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSuccess ? 'Copied' : 'Copy text'}</span>
            </button>

            {selectedChannel === 'sms' && (
              <button
                onClick={handleOpenExternalApp}
                className="px-3 py-2 vl-btn-secondary border rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                title="Open your device Messages app instead"
              >
                <span>Messages app</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            )}
          </div>

          {selectedChannel === 'sms' && (
            <button
              onClick={handleSendTwilioSms}
              disabled={isSending}
              className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{isSending ? 'Sending via Twilio...' : 'Send SMS via Twilio'}</span>
            </button>
          )}

          {selectedChannel === 'email' && (
            <button
              onClick={handleSendResendEmail}
              disabled={isSending}
              className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              <span>{isSending ? 'Sending via Resend...' : 'Send email via Resend'}</span>
            </button>
          )}

          {(selectedChannel === 'whatsapp' || selectedChannel === 'telegram') && (
            <button
              onClick={handleOpenExternalApp}
              className="px-4 py-2 vl-btn-primary border rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{selectedChannel === 'whatsapp' ? 'Open WhatsApp' : 'Open Telegram'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        )}
      </div>
    </div>
  );
};
