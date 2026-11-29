'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  FolderOpen,
  HardDrive,
  Link2,
  Loader2,
  Pause,
  Play,
  Radar,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react';
import { formatBytes, inferCategoryFromFilename } from '@/lib/format';
import type { AppSettings, CloudFile, DownloadCategory, DownloadItem } from '@/lib/types';

interface ProbeResult {
  filename: string;
  fileName?: string;
  category: DownloadCategory;
  totalBytes: number;
  sizeBytes: number | null;
  supportsRange: boolean;
  acceptRanges?: boolean;
  suggestedConnections: number;
  server: string;
  latencyMs: number;
  liveProbed?: boolean;
  status?: number;
  httpStatus?: number;
  contentType?: string;
  finalUrl?: string;
}

export function AddDownloadModal({
  isLight,
  defaultSavePath,
  defaultMaxConnections,
  onClose,
  onAdd,
}: {
  isLight: boolean;
  defaultSavePath: string;
  defaultMaxConnections: number;
  onClose: () => void;
  onAdd: (payload: {
    url: string;
    filename: string;
    category: DownloadCategory;
    totalBytes: number;
    maxConnections: number;
    speedLimitBps: number | null;
    savePath: string;
    liveProbed?: boolean;
    contentType?: string;
    acceptRanges?: boolean;
    httpStatus?: number;
  }) => Promise<void>;
}) {
  const [url, setUrl] = useState('');
  const [filename, setFilename] = useState('');
  const [category, setCategory] = useState<DownloadCategory>('Programs');
  const [savePath, setSavePath] = useState(defaultSavePath);
  const [maxConnections, setMaxConnections] = useState(defaultMaxConnections);
  const [speedLimitValue, setSpeedLimitValue] = useState<string>('0');
  const [probing, setProbing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [probeInfo, setProbeInfo] = useState<ProbeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleProbe = async (targetUrl?: string) => {
    const u = (targetUrl ?? url).trim();
    if (!u) {
      setError('Enter an HTTP or HTTPS URL to probe.');
      return;
    }
    setError(null);
    setProbing(true);
    try {
      const res = await fetch('/api/downloads/probe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: u }),
      });
      const data = (await res.json()) as ProbeResult & { error?: string };
      if (!res.ok) {
        setProbeInfo(null);
        setError(data.error || 'Could not probe URL');
      } else {
        setProbeInfo(data);
        setFilename(data.fileName ?? data.filename ?? '');
        setCategory(data.category);
        setMaxConnections(data.suggestedConnections);
      }
    } catch {
      setProbeInfo(null);
      setError('Network error while probing URL.');
    } finally {
      setProbing(false);
    }
  };

  const handleUrlChange = (val: string) => {
    setUrl(val);
    setProbeInfo(null);
    if (!filename.trim()) {
      try {
        const parsed = new URL(val.startsWith('http') ? val : `https://${val}`);
        const tail = parsed.pathname.split('/').filter(Boolean).pop();
        if (tail && tail.includes('.')) {
          const decoded = decodeURIComponent(tail);
          setCategory(inferCategoryFromFilename(decoded));
        }
      } catch {
        // ignore partial typing
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError('URL is required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const limitMbps = Number(speedLimitValue);
      const resolvedTotalBytes =
        probeInfo?.sizeBytes && probeInfo.sizeBytes > 0
          ? probeInfo.sizeBytes
          : probeInfo?.totalBytes && probeInfo.totalBytes > 0
            ? probeInfo.totalBytes
            : 412 * 1024 * 1024;
      await onAdd({
        url: trimmed,
        filename: filename.trim() || probeInfo?.fileName || probeInfo?.filename || '',
        category,
        totalBytes: resolvedTotalBytes,
        maxConnections,
        speedLimitBps: limitMbps > 0 ? limitMbps * 1024 * 1024 : null,
        savePath: savePath.trim() || defaultSavePath,
        liveProbed: probeInfo?.liveProbed,
        contentType: probeInfo?.contentType,
        acceptRanges: probeInfo?.acceptRanges ?? probeInfo?.supportsRange,
        httpStatus: probeInfo?.httpStatus ?? probeInfo?.status,
      });
      onClose();
    } catch {
      setError('Failed to queue download.');
    } finally {
      setSubmitting(false);
    }
  };

  const panelBg = isLight
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#151820] border-[#252A36] text-slate-100';
  const inputBg = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-[#111318] border-[#252A36] text-slate-100 placeholder:text-slate-500';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4">
      <div className={`w-full max-w-lg rounded-xl border shadow-2xl ${panelBg}`}>
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            isLight ? 'border-slate-200' : 'border-[#252A36]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#F97316]/15 text-[#F97316] flex items-center justify-center">
              <Link2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Add New Download</h2>
              <p className="text-[11px] text-slate-400">Multi-segment HTTP/2 range accelerator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-medium text-slate-400">Source URL</label>
              <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const sample = 'https://www.rfc-editor.org/rfc/rfc9110.txt';
                    setUrl(sample);
                    setFilename('');
                    void handleProbe(sample);
                  }}
                  className="px-2 py-0.5 rounded bg-[#F97316]/10 text-[#F97316] hover:bg-[#F97316]/20 transition-colors"
                >
                  RFC 9110 (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sample = 'https://raw.githubusercontent.com/vercel/next.js/canary/README.md';
                    setUrl(sample);
                    setFilename('');
                    void handleProbe(sample);
                  }}
                  className="px-2 py-0.5 rounded bg-[#3B82F6]/10 text-[#3B82F6] hover:bg-[#3B82F6]/20 transition-colors"
                >
                  Next.js README (.md)
                </button>
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://www.rfc-editor.org/rfc/rfc9110.txt"
                autoFocus
                className={`flex-1 px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              />
              <button
                type="button"
                onClick={() => void handleProbe()}
                disabled={probing}
                className={`px-3 py-2 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors ${
                  isLight
                    ? 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                    : 'bg-[#1A1E28] border-[#252A36] hover:bg-[#232836] text-slate-200'
                }`}
              >
                {probing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F97316]" />
                ) : (
                  <Radar className="w-3.5 h-3.5 text-[#F97316]" />
                )}
                Probe URL
              </button>
            </div>
          </div>

          {probeInfo && (
            <div
              className={`rounded-lg border px-3 py-2.5 text-[11px] space-y-1.5 ${
                isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-emerald-600' : 'text-emerald-400'}`} />
                  <span
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold ${
                      isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    LIVE HTTP {probeInfo.httpStatus ?? probeInfo.status ?? 200}
                  </span>
                  <span className="font-medium truncate">{probeInfo.server}</span>
                </div>
                <span className="font-mono text-[10px] shrink-0 opacity-85 tabular-nums">
                  {probeInfo.latencyMs} ms
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 opacity-85 text-[11px] pl-6">
                <span className="tabular-nums font-medium">
                  {probeInfo.sizeBytes !== null && probeInfo.sizeBytes >= 0
                    ? `${formatBytes(probeInfo.sizeBytes)} (${probeInfo.sizeBytes.toLocaleString()} B)`
                    : 'Chunked / Unknown size'}
                </span>
                <span>·</span>
                <span className="font-mono text-[10px]">
                  {probeInfo.contentType || 'application/octet-stream'}
                </span>
                <span>·</span>
                <span>
                  {(probeInfo.acceptRanges ?? probeInfo.supportsRange)
                    ? 'Multi-Segment Range Ready'
                    : 'Single Stream'}
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Save Filename</label>
              <input
                type="text"
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="Auto-detect from URL"
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DownloadCategory)}
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              >
                <option value="Programs">Programs</option>
                <option value="Video">Video</option>
                <option value="Music">Music</option>
                <option value="Documents">Documents</option>
                <option value="Compressed">Compressed</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Save To Folder</label>
            <input
              type="text"
              value={savePath}
              onChange={(e) => setSavePath(e.target.value)}
              className={`w-full px-3 py-2 text-xs font-mono rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Max Connections</label>
              <select
                value={maxConnections}
                onChange={(e) => setMaxConnections(Number(e.target.value))}
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              >
                <option value={4}>Auto, peak 4 (Recommended)</option>
                <option value={8}>8 segments (Aggressive)</option>
                <option value={2}>2 segments</option>
                <option value={1}>1 connection</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Speed Limit</label>
              <select
                value={speedLimitValue}
                onChange={(e) => setSpeedLimitValue(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              >
                <option value="0">No limit</option>
                <option value="1">1 MB/s</option>
                <option value="5">5 MB/s</option>
                <option value="10">10 MB/s</option>
                <option value="25">25 MB/s</option>
              </select>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                isLight
                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  : 'border-[#252A36] text-slate-300 hover:bg-white/5'
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              Start Download
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ShowInFolderModal({
  item,
  isLight,
  onClose,
}: {
  item: DownloadItem;
  isLight: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const fullPath = `${item.savePath.replace(/[\\/]$/, '')}\\${item.filename}`;

  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(fullPath);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4">
      <div
        className={`w-full max-w-md rounded-xl border shadow-2xl ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#151820] border-[#252A36] text-slate-100'
        }`}
      >
        <div
          className={`flex items-center justify-between px-4 py-3 border-b ${
            isLight ? 'border-slate-200' : 'border-[#252A36]'
          }`}
        >
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#F97316]" />
            <span className="text-xs font-semibold">Show in Folder</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-slate-400"
            aria-label="Close folder preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div
            className={`px-3 py-2 rounded-lg border font-mono text-[11px] flex items-center justify-between gap-2 ${
              isLight ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-[#111318] border-[#252A36] text-slate-300'
            }`}
          >
            <span className="truncate">{fullPath}</span>
            <button
              type="button"
              onClick={() => void copyPath()}
              className="shrink-0 px-2 py-1 rounded bg-[#F97316]/15 text-[#F97316] hover:bg-[#F97316]/25 flex items-center gap-1 text-[10px] font-sans font-semibold"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          <div
            className={`rounded-lg border divide-y text-xs ${
              isLight
                ? 'border-slate-200 divide-slate-200 bg-slate-50/70'
                : 'border-[#252A36] divide-[#252A36] bg-[#111318]'
            }`}
          >
            <div className="px-3 py-2 flex items-center justify-between opacity-55">
              <span>.. (Parent Directory)</span>
              <span className="text-[11px]">Folder</span>
            </div>
            <div
              className={`px-3 py-2.5 flex items-center justify-between font-medium ${
                isLight ? 'bg-orange-50 text-orange-950' : 'bg-[#F97316]/12 text-white'
              }`}
            >
              <span className="truncate pr-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#F97316] shrink-0" />
                {item.filename}
                {item.status !== 'completed' ? '.cnpart' : ''}
              </span>
              <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                {formatBytes(item.downloadedBytes)}
              </span>
            </div>
            <div className="px-3 py-2 flex items-center justify-between opacity-55">
              <span>desktop.ini</span>
              <span className="text-[11px]">282 B</span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
            <span>Status: {item.status === 'completed' ? 'Verified on disk' : 'Pre-allocated sparse file'}</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-[#F97316] text-white font-semibold text-xs hover:bg-[#EA580C]"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsModal({
  settings,
  isLight,
  onClose,
  onSave,
}: {
  settings: AppSettings;
  isLight: boolean;
  onClose: () => void;
  onSave: (next: Partial<AppSettings>) => Promise<void>;
}) {
  const [defaultSavePath, setDefaultSavePath] = useState(settings.defaultSavePath);
  const [defaultMaxConnections, setDefaultMaxConnections] = useState(settings.defaultMaxConnections);
  const [globalLimit, setGlobalLimit] = useState(
    settings.globalSpeedLimitBps ? String(Math.round(settings.globalSpeedLimitBps / (1024 * 1024))) : '0'
  );
  const [theme, setTheme] = useState<'dark' | 'light'>(settings.theme);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const mbps = Number(globalLimit);
      await onSave({
        defaultSavePath: defaultSavePath.trim() || 'C:\\Users\\connectln\\Downloads',
        defaultMaxConnections,
        globalSpeedLimitBps: mbps > 0 ? mbps * 1024 * 1024 : null,
        theme,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const panelBg = isLight
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#151820] border-[#252A36] text-slate-100';
  const inputBg = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900'
    : 'bg-[#111318] border-[#252A36] text-slate-100';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-[2px] p-4">
      <div className={`w-full max-w-md rounded-xl border shadow-2xl ${panelBg}`}>
        <div
          className={`flex items-center justify-between px-5 py-3.5 border-b ${
            isLight ? 'border-slate-200' : 'border-[#252A36]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#F97316]" />
            <h2 className="text-sm font-semibold">ConnectLn Fetch Engine Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-slate-400"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Default Download Directory</label>
            <input
              type="text"
              value={defaultSavePath}
              onChange={(e) => setDefaultSavePath(e.target.value)}
              className={`w-full px-3 py-2 text-xs font-mono rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Default Connections</label>
              <select
                value={defaultMaxConnections}
                onChange={(e) => setDefaultMaxConnections(Number(e.target.value))}
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              >
                <option value={4}>Auto, peak 4</option>
                <option value={8}>Peak 8</option>
                <option value={2}>Peak 2</option>
                <option value={1}>Single stream</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400">Global Speed Limit</label>
              <select
                value={globalLimit}
                onChange={(e) => setGlobalLimit(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputBg}`}
              >
                <option value="0">No limit</option>
                <option value="1">1 MB/s</option>
                <option value="5">5 MB/s</option>
                <option value="10">10 MB/s</option>
                <option value="25">25 MB/s</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Appearance Theme</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  theme === 'dark'
                    ? 'border-[#F97316] bg-[#F97316]/15 text-[#F97316]'
                    : isLight
                      ? 'border-slate-200 text-slate-600'
                      : 'border-[#252A36] text-slate-400'
                }`}
              >
                Obsidian Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  theme === 'light'
                    ? 'border-[#F97316] bg-[#F97316]/15 text-[#F97316]'
                    : isLight
                      ? 'border-slate-200 text-slate-600'
                      : 'border-[#252A36] text-slate-400'
                }`}
              >
                Daylight Crisp
              </button>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3 text-[11px] flex items-center gap-2.5 ${
              isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#111318] border-[#252A36] text-slate-400'
            }`}
          >
            <HardDrive className="w-4 h-4 text-[#3B82F6] shrink-0" />
            <div>
              <div className="font-semibold text-slate-300 dark:text-slate-200">
                ConnectLn Fetch {settings.engineVersion} · engine {settings.engineVersion}
              </div>
              <div>Adaptive dynamic segment splitting & HTTP/2 byte-range verification active.</div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs rounded-lg border border-[#252A36] text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function StreamPreviewModal({
  file,
  isLight,
  onClose,
  onSendToQueue,
}: {
  file: CloudFile;
  isLight: boolean;
  onClose: () => void;
  onSendToQueue: (file: CloudFile) => void;
}) {
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(24);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-xl rounded-xl border shadow-2xl overflow-hidden ${
          isLight ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#151820] border-[#252A36] text-slate-100'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#252A36]">
          <div className="min-w-0">
            <h3 className="text-xs font-semibold truncate">{file.name}</h3>
            <p className="text-[11px] text-slate-400">
              ConnectLn Cloud Vault Edge Stream · {formatBytes(file.sizeBytes)} · Direct TLS Tunnel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pure SVG vector media canvas (never external image URLs) */}
        <div className="relative bg-[#0B0D12] aspect-video flex flex-col items-center justify-center overflow-hidden">
          <svg viewBox="0 0 640 360" className="w-full h-full">
            <defs>
              <radialGradient id="cloudStreamGlow" cx="50%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#F97316" stopOpacity="0.28" />
                <stop offset="60%" stopColor="#3B82F6" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0B0D12" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="640" height="360" fill="url(#cloudStreamGlow)" />
            <circle cx="320" cy="165" r="56" fill="#151820" stroke="#F97316" strokeWidth="2" strokeOpacity="0.7" />
            <polygon points="308,143 346,165 308,187" fill="#F97316" />
            <text
              x="320"
              y="255"
              textAnchor="middle"
              fill="#E2E8F0"
              fontSize="14"
              fontWeight="600"
              fontFamily="sans-serif"
            >
              {file.name}
            </text>
            <text
              x="320"
              y="278"
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="11"
              fontFamily="monospace"
            >
              {playing ? 'STREAMING · 2160p60 · DIRECT CLOUD EDGE BUFFER' : 'PAUSED · CLOUD STREAM READY'}
            </text>
          </svg>
        </div>

        <div className="px-4 py-3 space-y-2.5">
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => setProgress(Number(e.target.value))}
            className="w-full accent-[#F97316] cursor-pointer"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center gap-1.5"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                02:{String(Math.floor(progress * 0.59)).padStart(2, '0')} / 09:56
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                onSendToQueue(file);
                onClose();
              }}
              className="px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-xs font-semibold"
            >
              Send to Fetch Queue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
