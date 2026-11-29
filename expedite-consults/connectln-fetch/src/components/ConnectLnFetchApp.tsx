'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  FileDown,
  FolderOpen,
  Gauge,
  Layers,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  distributeBytesAcrossSegments,
  formatBytes,
  formatEta,
  formatSpeed,
} from '@/lib/format';
import type {
  AppSettings,
  CloudFetchState,
  CloudFile,
  CloudFolder,
  DownloadCategory,
  DownloadItem,
  SidebarFilter,
} from '@/lib/types';
import { CloudFetchView } from './CloudFetchView';
import {
  CategoryIcon,
  ConnectLnFetchLogo,
  SegmentMap,
  SpeedSparkline,
} from './ConnectLnIcons';
import {
  AddDownloadModal,
  SettingsModal,
  ShowInFolderModal,
  StreamPreviewModal,
} from './Modals';

interface ConnectLnFetchAppProps {
  initialDownloads: DownloadItem[];
  initialCloudFetch: CloudFetchState;
  initialSettings: AppSettings;
}

const CATEGORIES: DownloadCategory[] = [
  'Video',
  'Music',
  'Documents',
  'Compressed',
  'Programs',
];

function isStreamableRealUrl(item: DownloadItem): boolean {
  const trimmed = item.url.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return false;
  }
  return Boolean(item.liveProbed) || !trimmed.includes('connectln.app');
}

export function ConnectLnFetchApp({
  initialDownloads,
  initialCloudFetch,
  initialSettings,
}: ConnectLnFetchAppProps) {
  const [downloads, setDownloads] = useState<DownloadItem[]>(initialDownloads);
  const [cloudFetch, setCloudFetch] = useState<CloudFetchState>(initialCloudFetch);
  const [settings, setSettings] = useState<AppSettings>(initialSettings);

  const [activeFilter, setActiveFilter] = useState<SidebarFilter>({
    kind: 'status',
    value: 'all',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    initialDownloads[0]?.id ?? null
  );
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    const first = initialDownloads[0]?.id;
    return first ? { [first]: true } : {};
  });

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [folderModalItem, setFolderModalItem] = useState<DownloadItem | null>(null);
  const [previewCloudFile, setPreviewCloudFile] = useState<CloudFile | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const downloadsRef = useRef<DownloadItem[]>(downloads);
  const settingsRef = useRef<AppSettings>(settings);

  useEffect(() => {
    downloadsRef.current = downloads;
  }, [downloads]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const isLight = settings.theme === 'light';

  // Ctrl+F / Cmd+F keyboard shortcut for Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'Escape') {
        if (document.activeElement === searchInputRef.current && searchQuery) {
          setSearchQuery('');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchQuery]);

  // Real-time multi-segment download simulation engine (ticks every 1000ms)
  useEffect(() => {
    let tickCounter = 0;

    const interval = setInterval(() => {
      tickCounter += 1;
      const globalCap = settingsRef.current.globalSpeedLimitBps;
      const currentList = downloadsRef.current;
      const activeItems = currentList.filter((d) => d.status === 'downloading');

      if (activeItems.length === 0) return;

      const perItemGlobalShare =
        globalCap && globalCap > 0 ? globalCap / activeItems.length : null;

      const completedNow: DownloadItem[] = [];
      const updatedActive: DownloadItem[] = [];

      setDownloads((prev) =>
        prev.map((item) => {
          if (item.status !== 'downloading') return item;

          // Natural fluctuating throughput around 7.6 - 10.4 MB/s
          const baseMbps = 8.4 + Math.sin(tickCounter * 0.65 + item.filename.length) * 1.15 + (Math.random() - 0.5) * 0.7;
          let targetBps = Math.max(1.8 * 1024 * 1024, baseMbps * 1024 * 1024);

          if (item.speedLimitBps && item.speedLimitBps > 0) {
            targetBps = Math.min(targetBps, item.speedLimitBps * (0.94 + Math.random() * 0.08));
          }
          if (perItemGlobalShare && perItemGlobalShare > 0) {
            targetBps = Math.min(targetBps, perItemGlobalShare * (0.94 + Math.random() * 0.08));
          }

          const deltaBytes = Math.round(targetBps);
          const nextDownloaded = Math.min(item.totalBytes, item.downloadedBytes + deltaBytes);
          const actualDelta = nextDownloaded - item.downloadedBytes;
          const nextSegments = distributeBytesAcrossSegments(
            item.segments,
            actualDelta,
            item.totalBytes
          );

          const mbpsReading = Number((targetBps / (1024 * 1024)).toFixed(2));
          const nextHistory = [...item.speedHistory.slice(-29), mbpsReading];
          const isFinished = nextDownloaded >= item.totalBytes;

          const nextItem: DownloadItem = {
            ...item,
            downloadedBytes: nextDownloaded,
            speedBps: isFinished ? 0 : targetBps,
            speedHistory: nextHistory,
            segments: isFinished
              ? nextSegments.map((s) => ({
                  ...s,
                  downloadedBytes: s.endByte - s.startByte + 1,
                  state: 'done',
                }))
              : nextSegments,
            status: isFinished ? 'completed' : 'downloading',
            activeConnections: isFinished ? 0 : Math.min(item.maxConnections, Math.max(1, item.activeConnections)),
          };

          if (isFinished) {
            completedNow.push(nextItem);
          } else {
            updatedActive.push(nextItem);
          }

          return nextItem;
        })
      );

      // Persist immediately when an item completes, or every 4 ticks for active items
      for (const finished of completedNow) {
        void fetch(`/api/downloads/${finished.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'completed',
            downloadedBytes: finished.downloadedBytes,
            speedBps: 0,
            speedHistory: finished.speedHistory,
            segments: finished.segments,
            activeConnections: 0,
          }),
        });
      }

      if (tickCounter % 4 === 0) {
        for (const active of updatedActive) {
          void fetch(`/api/downloads/${active.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              downloadedBytes: active.downloadedBytes,
              speedBps: active.speedBps,
              speedHistory: active.speedHistory,
              segments: active.segments,
            }),
          });
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Sidebar live counts
  const counts = useMemo(() => {
    const statusCounts = {
      all: downloads.length,
      downloading: 0,
      completed: 0,
      paused_queued: 0,
      failed: 0,
    };
    const catCounts: Record<DownloadCategory, number> = {
      Video: 0,
      Music: 0,
      Documents: 0,
      Compressed: 0,
      Programs: 0,
    };

    for (const d of downloads) {
      if (d.status === 'downloading') statusCounts.downloading += 1;
      else if (d.status === 'completed') statusCounts.completed += 1;
      else if (d.status === 'paused' || d.status === 'queued') statusCounts.paused_queued += 1;
      else if (d.status === 'failed') statusCounts.failed += 1;
      catCounts[d.category] = (catCounts[d.category] ?? 0) + 1;
    }
    return { statusCounts, catCounts };
  }, [downloads]);

  // Filtered queue list
  const visibleDownloads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return downloads.filter((item) => {
      if (activeFilter.kind === 'status') {
        if (activeFilter.value === 'downloading' && item.status !== 'downloading') return false;
        if (activeFilter.value === 'completed' && item.status !== 'completed') return false;
        if (
          activeFilter.value === 'paused_queued' &&
          item.status !== 'paused' &&
          item.status !== 'queued'
        ) {
          return false;
        }
        if (activeFilter.value === 'failed' && item.status !== 'failed') return false;
      } else if (activeFilter.kind === 'category') {
        if (item.category !== activeFilter.value) return false;
      }

      if (q) {
        const hay = `${item.filename} ${item.category} ${item.source} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [downloads, activeFilter, searchQuery]);

  const selectedDownload = useMemo(
    () => downloads.find((d) => d.id === selectedId) ?? visibleDownloads[0] ?? null,
    [downloads, selectedId, visibleDownloads]
  );

  const checkedList = useMemo(
    () => visibleDownloads.filter((d) => checkedIds[d.id]).map((d) => d.id),
    [visibleDownloads, checkedIds]
  );

  const allVisibleChecked =
    visibleDownloads.length > 0 && checkedList.length === visibleDownloads.length;

  const totalSpeedBps = useMemo(
    () =>
      downloads
        .filter((d) => d.status === 'downloading')
        .reduce((acc, d) => acc + d.speedBps, 0),
    [downloads]
  );

  const activeDownloadCount = counts.statusCounts.downloading;

  // Actions
  const handleAddDownload = useCallback(
    async (payload: {
      url: string;
      filename: string;
      category: DownloadCategory;
      totalBytes: number;
      maxConnections: number;
      speedLimitBps: number | null;
      savePath: string;
      source?: string;
      liveProbed?: boolean;
      contentType?: string;
      acceptRanges?: boolean;
      httpStatus?: number;
    }) => {
      const res = await fetch('/api/downloads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create download');
      const data = (await res.json()) as { download: DownloadItem };
      setDownloads((prev) => [data.download, ...prev]);
      setSelectedId(data.download.id);
      setInspectorOpen(true);
      setCheckedIds({ [data.download.id]: true });
      if (activeFilter.kind === 'workspace') {
        setActiveFilter({ kind: 'status', value: 'all' });
      }
    },
    [activeFilter.kind]
  );

  const handleRowAction = useCallback(
    async (id: string, action: 'pause' | 'resume' | 'retry') => {
      // Optimistic update
      setDownloads((prev) =>
        prev.map((d) => {
          if (d.id !== id) return d;
          if (action === 'pause') {
            return { ...d, status: 'paused', speedBps: 0, activeConnections: 0 };
          }
          return {
            ...d,
            status: 'downloading',
            speedBps: d.speedBps > 0 ? d.speedBps : 8.2 * 1024 * 1024,
            activeConnections: 1,
            errorMessage: undefined,
            reconnects: action === 'retry' ? d.reconnects + 1 : d.reconnects,
          };
        })
      );

      const res = await fetch(`/api/downloads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = (await res.json()) as { download: DownloadItem };
        setDownloads((prev) => prev.map((d) => (d.id === id ? data.download : d)));
      }
    },
    []
  );

  const handleDeleteOne = useCallback(async (id: string) => {
    setDownloads((prev) => prev.filter((d) => d.id !== id));
    setCheckedIds((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
    await fetch(`/api/downloads/${id}`, { method: 'DELETE' });
  }, []);

  const handleBatchAction = useCallback(
    async (batchAction: 'resume' | 'pause' | 'delete') => {
      if (checkedList.length === 0) return;
      const idSet = new Set(checkedList);

      if (batchAction === 'delete') {
        setDownloads((prev) => prev.filter((d) => !idSet.has(d.id)));
        setCheckedIds({});
      } else if (batchAction === 'pause') {
        setDownloads((prev) =>
          prev.map((d) =>
            idSet.has(d.id) && d.status === 'downloading'
              ? { ...d, status: 'paused', speedBps: 0, activeConnections: 0 }
              : d
          )
        );
      } else if (batchAction === 'resume') {
        setDownloads((prev) =>
          prev.map((d) =>
            idSet.has(d.id) && (d.status === 'paused' || d.status === 'queued' || d.status === 'failed')
              ? {
                  ...d,
                  status: 'downloading',
                  speedBps: d.speedBps > 0 ? d.speedBps : 8.0 * 1024 * 1024,
                  activeConnections: 1,
                  errorMessage: undefined,
                }
              : d
          )
        );
      }

      await fetch('/api/downloads', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchAction, ids: checkedList }),
      });
    },
    [checkedList]
  );

  const handleUpdateFileSpeedLimit = useCallback(async (id: string, limitBps: number | null) => {
    setDownloads((prev) =>
      prev.map((d) => (d.id === id ? { ...d, speedLimitBps: limitBps } : d))
    );
    await fetch(`/api/downloads/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ speedLimitBps: limitBps }),
    });
  }, []);

  const handleSaveSettings = useCallback(async (next: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...next }));
    await fetch('/api/downloads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: next }),
    });
  }, []);

  // Cloud Fetch API handlers
  const handleCloudFetchUrl = async (url: string) => {
    const res = await fetch('/api/cloud', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'fetch_url', url }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error || 'Cloud Fetch failed' };
    }
    setCloudFetch(data.cloudFetch);
    return {};
  };

  const handleCreateCloudFolder = async (name: string) => {
    const res = await fetch('/api/cloud', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_folder', name }),
    });
    if (res.ok) {
      const data = await res.json();
      setCloudFetch(data.cloudFetch);
    }
  };

  const handleDeleteCloudFolder = async (folderId: string) => {
    const res = await fetch(`/api/cloud?folderId=${encodeURIComponent(folderId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      setCloudFetch(data.cloudFetch);
    }
  };

  const handleDeleteCloudFile = async (folderId: string, fileId: string) => {
    const res = await fetch(
      `/api/cloud?folderId=${encodeURIComponent(folderId)}&fileId=${encodeURIComponent(fileId)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      const data = await res.json();
      setCloudFetch(data.cloudFetch);
    }
  };

  const handleSendCloudFileToQueue = async (file: CloudFile) => {
    await handleAddDownload({
      url: file.directUrl,
      filename: file.name,
      category: file.category,
      totalBytes: file.sizeBytes,
      maxConnections: settings.defaultMaxConnections,
      speedLimitBps: null,
      savePath: settings.defaultSavePath,
      source: 'ConnectLn Cloud Vault',
    });
  };

  const handleSendCloudFolderToQueue = async (folder: CloudFolder) => {
    for (const file of folder.files) {
      await handleSendCloudFileToQueue(file);
    }
  };

  // Theme classes matching ConnectLn Fetch palette
  const shellBg = isLight ? 'bg-[#F4F6F9] text-slate-900' : 'bg-[#111318] text-slate-100';
  const sidebarBg = isLight
    ? 'bg-white border-slate-200'
    : 'bg-[#151820] border-[#252A36]';
  const toolbarBg = isLight
    ? 'bg-white border-slate-200'
    : 'bg-[#151820] border-[#252A36]';
  const rowSelectedBg = isLight ? 'bg-[#EEF2F7]' : 'bg-[#1A1E28]';
  const rowHoverBg = isLight ? 'hover:bg-slate-100/80' : 'hover:bg-[#1A1E28]/65';
  const borderCol = isLight ? 'border-slate-200' : 'border-[#252A36]';
  const mutedText = isLight ? 'text-slate-500' : 'text-slate-400';

  const statusNavItems: {
    key: 'all' | 'downloading' | 'completed' | 'paused_queued' | 'failed';
    label: string;
    count: number;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'all',
      label: 'All downloads',
      count: counts.statusCounts.all,
      icon: <Layers className="w-4 h-4" />,
    },
    {
      key: 'downloading',
      label: 'Downloading',
      count: counts.statusCounts.downloading,
      icon: <Download className="w-4 h-4" />,
    },
    {
      key: 'completed',
      label: 'Completed',
      count: counts.statusCounts.completed,
      icon: <CheckCircle2 className="w-4 h-4" />,
    },
    {
      key: 'paused_queued',
      label: 'Paused & queued',
      count: counts.statusCounts.paused_queued,
      icon: <Clock className="w-4 h-4" />,
    },
    {
      key: 'failed',
      label: 'Failed',
      count: counts.statusCounts.failed,
      icon: <AlertCircle className="w-4 h-4" />,
    },
  ];

  const renderStatusBadge = (status: DownloadItem['status']) => {
    if (status === 'downloading') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F97316]/15 text-[#F97316] border border-[#F97316]/25">
          Downloading
        </span>
      );
    }
    if (status === 'completed') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/25">
          Completed
        </span>
      );
    }
    if (status === 'paused' || status === 'queued') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-500/15 text-slate-400 border border-slate-500/25">
          {status === 'paused' ? 'Paused' : 'Queued'}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/25">
        Failed
      </span>
    );
  };

  return (
    <div className={`h-screen w-screen overflow-hidden flex flex-col select-none ${shellBg}`}>
      {/* Top Toolbar */}
      <header
        className={`h-[52px] shrink-0 border-b px-3.5 flex items-center justify-between gap-3 ${toolbarBg}`}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="h-8 px-3.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-orange-500/20 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add URL
          </button>

          <div className={`h-5 w-px mx-1 ${isLight ? 'bg-slate-200' : 'bg-[#252A36]'}`} />

          {/* Batch Actions */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={checkedList.length === 0}
              onClick={() => void handleBatchAction('resume')}
              title="Resume selected"
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 ${
                isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#1A1E28] text-slate-300'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={checkedList.length === 0}
              onClick={() => void handleBatchAction('pause')}
              title="Pause selected"
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 ${
                isLight ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-[#1A1E28] text-slate-300'
              }`}
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={checkedList.length === 0}
              onClick={() => void handleBatchAction('delete')}
              title="Delete selected"
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 ${
                isLight
                  ? 'hover:bg-rose-50 text-slate-700 hover:text-rose-600'
                  : 'hover:bg-rose-500/10 text-slate-300 hover:text-rose-400'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Search Input (Ctrl+F) */}
        <div className="flex-1 max-w-md relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search (Ctrl+F)"
            className={`w-full h-8 pl-8 pr-8 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] transition-colors ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
                : 'bg-[#111318] border-[#252A36] text-slate-100 placeholder:text-slate-500'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right Controls: Global Speed Limit, Theme Toggle, Settings */}
        <div className="flex items-center gap-2">
          <div
            className={`h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-700'
                : 'bg-[#111318] border-[#252A36] text-slate-300'
            }`}
          >
            <Gauge className="w-3.5 h-3.5 text-[#F97316]" />
            <select
              aria-label="Global speed throttle"
              value={
                settings.globalSpeedLimitBps
                  ? String(Math.round(settings.globalSpeedLimitBps / (1024 * 1024)))
                  : '0'
              }
              onChange={(e) => {
                const mbps = Number(e.target.value);
                void handleSaveSettings({
                  globalSpeedLimitBps: mbps > 0 ? mbps * 1024 * 1024 : null,
                });
              }}
              className="bg-transparent text-xs focus:outline-none cursor-pointer"
            >
              <option value="0" className={isLight ? 'bg-white' : 'bg-[#151820]'}>
                No limit
              </option>
              <option value="1" className={isLight ? 'bg-white' : 'bg-[#151820]'}>
                1 MB/s
              </option>
              <option value="5" className={isLight ? 'bg-white' : 'bg-[#151820]'}>
                5 MB/s
              </option>
              <option value="10" className={isLight ? 'bg-white' : 'bg-[#151820]'}>
                10 MB/s
              </option>
              <option value="25" className={isLight ? 'bg-white' : 'bg-[#151820]'}>
                25 MB/s
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              void handleSaveSettings({ theme: isLight ? 'dark' : 'light' })
            }
            title={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-[#111318] border-[#252A36] text-slate-300 hover:bg-[#1A1E28]'
            }`}
          >
            {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            title="Engine settings"
            className={`h-8 w-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                : 'bg-[#111318] border-[#252A36] text-slate-300 hover:bg-[#1A1E28]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main 3-Column Desktop Shell */}
      <div className="flex-1 min-h-0 flex">
        {/* Left Sidebar (220px) */}
        <aside className={`w-[220px] shrink-0 border-r flex flex-col ${sidebarBg}`}>
          <div className="px-4 py-3.5 flex items-center gap-2.5">
            <ConnectLnFetchLogo className="w-7 h-7 shrink-0" />
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight">ConnectLn Fetch</div>
              <div className="text-[10px] text-slate-400">fetch.connectln.app</div>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto connectln-scroll px-2.5 pb-4 space-y-5">
            {/* Status Filters */}
            <div className="space-y-0.5">
              {statusNavItems.map((item) => {
                const isActive =
                  activeFilter.kind === 'status' && activeFilter.value === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      setActiveFilter({ kind: 'status', value: item.key })
                    }
                    className={`w-full px-2.5 py-2 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#F97316]/14 text-[#F97316] font-semibold'
                        : isLight
                          ? 'text-slate-600 hover:bg-slate-100'
                          : 'text-slate-300 hover:bg-[#1A1E28]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span
                      className={`text-[11px] tabular-nums px-1.5 py-0.2 rounded ${
                        isActive
                          ? 'text-[#F97316]'
                          : isLight
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Categories */}
            <div className="space-y-1">
              <div className="px-2.5 text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                CATEGORIES
              </div>
              <div className="space-y-0.5">
                {CATEGORIES.map((cat) => {
                  const isActive =
                    activeFilter.kind === 'category' && activeFilter.value === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setActiveFilter({ kind: 'category', value: cat })
                      }
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F97316]/14 text-[#F97316] font-semibold'
                          : isLight
                            ? 'text-slate-600 hover:bg-slate-100'
                            : 'text-slate-300 hover:bg-[#1A1E28]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                        <span>{cat}</span>
                      </span>
                      <span className="text-[11px] tabular-nums text-slate-500">
                        {counts.catCounts[cat]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cloud Fetch Workspace Switcher */}
            <div className={`pt-3 border-t ${borderCol}`}>
              <div className="px-2.5 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-slate-500">
                CLOUD WORKSPACE
              </div>
              <button
                type="button"
                onClick={() =>
                  setActiveFilter({ kind: 'workspace', value: 'cloud_fetch' })
                }
                className={`w-full px-2.5 py-2.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                  activeFilter.kind === 'workspace'
                    ? 'bg-[#F97316] text-white font-semibold shadow-sm shadow-orange-500/20'
                    : isLight
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                      : 'bg-[#1A1E28] text-slate-200 hover:bg-[#222736]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Cloud className="w-4 h-4 shrink-0" />
                  <span className="truncate">ConnectLn Cloud Vault</span>
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    activeFilter.kind === 'workspace' ? 'text-orange-100' : 'text-slate-400'
                  }`}
                >
                  {formatBytes(cloudFetch.usedBytes, 2)}
                </span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Center Canvas */}
        <main className="flex-1 min-w-0 flex flex-col">
          {activeFilter.kind === 'workspace' ? (
            <CloudFetchView
              cloudFetch={cloudFetch}
              isLight={isLight}
              onFetchUrl={handleCloudFetchUrl}
              onCreateFolder={handleCreateCloudFolder}
              onDeleteFolder={handleDeleteCloudFolder}
              onDeleteFile={handleDeleteCloudFile}
              onSendFileToQueue={handleSendCloudFileToQueue}
              onSendFolderToQueue={handleSendCloudFolderToQueue}
              onPreviewFile={(file) => setPreviewCloudFile(file)}
            />
          ) : (
            <>
              {/* Selection Header */}
              <div
                className={`h-9 shrink-0 px-4 border-b flex items-center justify-between text-xs ${borderCol} ${
                  isLight ? 'bg-slate-50/70' : 'bg-[#13161D]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={allVisibleChecked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        const allMap: Record<string, boolean> = {};
                        for (const d of visibleDownloads) allMap[d.id] = true;
                        setCheckedIds(allMap);
                      } else {
                        setCheckedIds({});
                      }
                    }}
                    aria-label="Select all visible downloads"
                    className="w-3.5 h-3.5 rounded accent-[#F97316] cursor-pointer"
                  />
                  <span className={`tabular-nums ${mutedText}`}>
                    {checkedList.length} of {visibleDownloads.length} selected
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  {activeFilter.kind === 'category' && (
                    <span className="px-2 py-0.5 rounded bg-[#F97316]/15 text-[#F97316] font-medium">
                      Category: {activeFilter.value}
                    </span>
                  )}
                  {searchQuery && (
                    <span className="px-2 py-0.5 rounded bg-[#3B82F6]/15 text-[#3B82F6] font-medium">
                      Filter: &ldquo;{searchQuery}&rdquo;
                    </span>
                  )}
                </div>
              </div>

              {/* Scrollable Queue Rows */}
              <div className="flex-1 overflow-y-auto connectln-scroll divide-y divide-transparent p-2 space-y-1">
                {visibleDownloads.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-8">
                    <div className="w-12 h-12 rounded-2xl bg-[#F97316]/10 text-[#F97316] flex items-center justify-center mb-3">
                      <Download className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-medium">No downloads in this view</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click <span className="text-[#F97316] font-semibold">+ Add URL</span> or clear your search filter.
                    </p>
                  </div>
                ) : (
                  visibleDownloads.map((item) => {
                    const pct =
                      item.totalBytes > 0
                        ? Math.min(100, (item.downloadedBytes / item.totalBytes) * 100)
                        : 0;
                    const isSelected = selectedDownload?.id === item.id && inspectorOpen;
                    const isChecked = !!checkedIds[item.id];
                    const remainingBytes = Math.max(0, item.totalBytes - item.downloadedBytes);

                    const barColor =
                      item.status === 'completed'
                        ? 'bg-[#22C55E]'
                        : item.status === 'downloading'
                          ? 'bg-[#F97316]'
                          : item.status === 'failed'
                            ? 'bg-rose-500'
                            : 'bg-slate-500';

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedId(item.id);
                          setInspectorOpen(true);
                        }}
                        className={`group relative rounded-lg px-3 py-2.5 flex items-center gap-3 border transition-colors cursor-pointer ${
                          isSelected
                            ? `${rowSelectedBg} border-[#F97316]/50`
                            : `border-transparent ${rowHoverBg}`
                        }`}
                      >
                        {/* Active left accent bar */}
                        {isSelected && (
                          <div className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#F97316]" />
                        )}

                        <input
                          type="checkbox"
                          checked={isChecked}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            setCheckedIds((prev) => ({
                              ...prev,
                              [item.id]: e.target.checked,
                            }));
                          }}
                          aria-label={`Select ${item.filename}`}
                          className="w-3.5 h-3.5 rounded accent-[#F97316] shrink-0 cursor-pointer"
                        />

                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            item.status === 'downloading'
                              ? 'bg-[#F97316]/15 text-[#F97316]'
                              : item.status === 'completed'
                                ? 'bg-[#22C55E]/12 text-[#22C55E]'
                                : item.status === 'failed'
                                  ? 'bg-rose-500/12 text-rose-400'
                                  : isLight
                                    ? 'bg-slate-100 text-slate-500'
                                    : 'bg-[#202532] text-slate-400'
                          }`}
                        >
                          <CategoryIcon category={item.category} className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[13px] font-medium truncate">
                                {item.filename}
                              </span>
                              {renderStatusBadge(item.status)}
                              {item.liveProbed && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shrink-0">
                                  LIVE HTTP {item.httpStatus ?? 200}
                                </span>
                              )}
                            </div>

                            {/* Hover Row Actions */}
                            <div
                              className={`flex items-center gap-1 transition-opacity shrink-0 ${
                                isSelected || item.liveProbed
                                  ? 'opacity-100'
                                  : 'opacity-0 group-hover:opacity-100'
                              }`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {isStreamableRealUrl(item) && (
                                <a
                                  href={`/api/downloads/stream?url=${encodeURIComponent(item.url)}`}
                                  download={item.filename}
                                  title="Save Real File"
                                  className={`px-2 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1 transition-colors ${
                                    isLight
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
                                      : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border-emerald-500/30'
                                  }`}
                                >
                                  <FileDown className="w-3 h-3" />
                                  Save Real File
                                </a>
                              )}
                              {item.status === 'downloading' && (
                                <button
                                  type="button"
                                  onClick={() => void handleRowAction(item.id, 'pause')}
                                  title="Pause"
                                  className="p-1.5 rounded-md hover:bg-white/10 text-slate-300"
                                >
                                  <Pause className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {(item.status === 'paused' || item.status === 'queued') && (
                                <button
                                  type="button"
                                  onClick={() => void handleRowAction(item.id, 'resume')}
                                  title="Resume"
                                  className="p-1.5 rounded-md hover:bg-[#F97316]/20 text-[#F97316]"
                                >
                                  <Play className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {item.status === 'failed' && (
                                <button
                                  type="button"
                                  onClick={() => void handleRowAction(item.id, 'retry')}
                                  title="Retry download"
                                  className="p-1.5 rounded-md hover:bg-[#F97316]/20 text-[#F97316]"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setFolderModalItem(item)}
                                title="Show in folder"
                                className="p-1.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-slate-200"
                              >
                                <FolderOpen className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteOne(item.id)}
                                title="Delete"
                                className="p-1.5 rounded-md hover:bg-rose-500/15 text-slate-400 hover:text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Thin Progress Bar */}
                          <div
                            className={`h-[3px] w-full rounded-full overflow-hidden ${
                              isLight ? 'bg-slate-200' : 'bg-[#252A36]'
                            }`}
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          {/* Subline */}
                          <div className={`text-[11px] flex items-center justify-between tabular-nums ${mutedText}`}>
                            {item.status === 'downloading' ? (
                              <span>
                                {formatBytes(item.downloadedBytes)} of {formatBytes(item.totalBytes)} ·{' '}
                                <span className="text-[#F97316] font-medium">
                                  {formatSpeed(item.speedBps)}
                                </span>{' '}
                                · {formatEta(remainingBytes, item.speedBps)}
                              </span>
                            ) : item.status === 'completed' ? (
                              <span>
                                {formatBytes(item.totalBytes)} · {item.category} · {item.source}
                              </span>
                            ) : item.status === 'failed' ? (
                              <span className="text-rose-400 truncate">
                                {formatBytes(item.downloadedBytes)} of {formatBytes(item.totalBytes)} ·{' '}
                                {item.errorMessage || 'Transfer interrupted'}
                              </span>
                            ) : (
                              <span>
                                {formatBytes(item.downloadedBytes)} of {formatBytes(item.totalBytes)} ·{' '}
                                {pct.toFixed(0)}% paused
                              </span>
                            )}
                            <span>{pct.toFixed(item.status === 'completed' ? 0 : 1)}%</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </main>

        {/* Right Live Inspector Panel (320px) */}
        {activeFilter.kind !== 'workspace' && inspectorOpen && selectedDownload && (
          <aside
            className={`w-[320px] shrink-0 border-l flex flex-col overflow-hidden ${sidebarBg}`}
          >
            {/* Inspector Header */}
            <div className={`px-4 py-3 border-b flex items-start justify-between gap-2 ${borderCol}`}>
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold truncate" title={selectedDownload.filename}>
                  {selectedDownload.filename}
                </div>
                <div className="flex items-center gap-2">
                  {renderStatusBadge(selectedDownload.status)}
                  <span className="text-[10px] text-slate-400">{selectedDownload.category}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-white/5 shrink-0"
                aria-label="Close inspector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Inspector Scrollable Body */}
            <div className="flex-1 overflow-y-auto connectln-scroll p-4 space-y-5">
              {/* Hero Throughput Readout + Live Sparkline */}
              <div className="space-y-2.5">
                <div className="flex items-baseline justify-between">
                  <span
                    className={`text-xl font-bold tracking-tight tabular-nums ${
                      selectedDownload.status === 'downloading'
                        ? 'text-[#F97316]'
                        : selectedDownload.status === 'completed'
                          ? 'text-[#22C55E]'
                          : ''
                    }`}
                  >
                    {selectedDownload.status === 'downloading'
                      ? formatSpeed(selectedDownload.speedBps)
                      : selectedDownload.status === 'completed'
                        ? 'Completed'
                        : selectedDownload.status === 'failed'
                          ? 'Failed'
                          : 'Paused'}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {(
                      (selectedDownload.downloadedBytes /
                        Math.max(1, selectedDownload.totalBytes)) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>

                <div className="text-[11px] text-slate-400 tabular-nums">
                  {selectedDownload.status === 'downloading'
                    ? `${formatEta(
                        Math.max(0, selectedDownload.totalBytes - selectedDownload.downloadedBytes),
                        selectedDownload.speedBps
                      )} · ${selectedDownload.activeConnections} of ${selectedDownload.activeConnections} connections`
                    : selectedDownload.status === 'completed'
                      ? `${formatBytes(selectedDownload.totalBytes)} · Integrity verified`
                      : `${formatBytes(selectedDownload.downloadedBytes)} of ${formatBytes(
                          selectedDownload.totalBytes
                        )} transferred`}
                </div>

                <SpeedSparkline
                  data={selectedDownload.speedHistory}
                  isActive={selectedDownload.status === 'downloading'}
                  isCompleted={selectedDownload.status === 'completed'}
                  isLight={isLight}
                />
              </div>

              {/* Segment Map */}
              <div className={`pt-4 border-t ${borderCol}`}>
                <SegmentMap
                  segments={selectedDownload.segments}
                  isCompleted={selectedDownload.status === 'completed'}
                  isLight={isLight}
                />
              </div>

              {/* Error Banner + Quick Retry if failed */}
              {selectedDownload.status === 'failed' && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 space-y-2">
                  <div className="text-[11px] text-rose-300 leading-relaxed">
                    {selectedDownload.errorMessage || 'Connection reset by upstream server.'}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRowAction(selectedDownload.id, 'retry')}
                    className="w-full py-1.5 rounded-md bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Retry Download
                  </button>
                </div>
              )}

              {/* Real HTTP Stream Download Button */}
              {isStreamableRealUrl(selectedDownload) && (
                <a
                  href={`/api/downloads/stream?url=${encodeURIComponent(selectedDownload.url)}`}
                  download={selectedDownload.filename}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Save Real File
                </a>
              )}

              {/* Detailed Telemetry Grid */}
              <div className={`pt-4 border-t space-y-2.5 text-xs ${borderCol}`}>
                {selectedDownload.liveProbed && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className={mutedText}>HTTP Status</span>
                      <span className="font-mono text-[11px] font-semibold text-emerald-400">
                        LIVE HTTP {selectedDownload.httpStatus ?? 200}
                      </span>
                    </div>
                    {selectedDownload.contentType && (
                      <div className="flex items-center justify-between gap-2">
                        <span className={mutedText}>MIME Type</span>
                        <span className="font-mono text-[11px] truncate max-w-[175px]" title={selectedDownload.contentType}>
                          {selectedDownload.contentType}
                        </span>
                      </div>
                    )}
                    {typeof selectedDownload.acceptRanges === 'boolean' && (
                      <div className="flex items-center justify-between">
                        <span className={mutedText}>Range Support</span>
                        <span className="font-medium">
                          {selectedDownload.acceptRanges ? 'Multi-Segment Range Ready' : 'Single Stream'}
                        </span>
                      </div>
                    )}
                  </>
                )}
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Downloaded</span>
                  <span className="font-medium tabular-nums">
                    {formatBytes(selectedDownload.downloadedBytes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Size</span>
                  <span className="font-medium tabular-nums">
                    {formatBytes(selectedDownload.totalBytes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Connections</span>
                  <span className="font-medium">{selectedDownload.connectionsMode}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Splits / races</span>
                  <span className="font-medium tabular-nums">{selectedDownload.splitsRaces}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Reconnects</span>
                  <span className="font-medium tabular-nums">{selectedDownload.reconnects}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Server push-backs</span>
                  <span className="font-medium tabular-nums">
                    {selectedDownload.serverPushbacks}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={mutedText}>Source</span>
                  <span className="font-medium">{selectedDownload.source}</span>
                </div>

                {/* Per-File Speed Limit Interactive Dropdown */}
                <div className="pt-1 space-y-1.5">
                  <label className={`block text-[11px] ${mutedText}`}>
                    Speed limit for this file
                  </label>
                  <select
                    value={
                      selectedDownload.speedLimitBps
                        ? String(Math.round(selectedDownload.speedLimitBps / (1024 * 1024)))
                        : '0'
                    }
                    onChange={(e) => {
                      const mbps = Number(e.target.value);
                      void handleUpdateFileSpeedLimit(
                        selectedDownload.id,
                        mbps > 0 ? mbps * 1024 * 1024 : null
                      );
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none focus:border-[#F97316] cursor-pointer ${
                      isLight
                        ? 'bg-slate-50 border-slate-200 text-slate-900'
                        : 'bg-[#111318] border-[#252A36] text-slate-100'
                    }`}
                  >
                    <option value="0">No limit</option>
                    <option value="1">1 MB/s</option>
                    <option value="5">5 MB/s</option>
                    <option value="10">10 MB/s</option>
                  </select>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className={mutedText}>Added</span>
                  <span className="font-medium tabular-nums">{selectedDownload.addedAt}</span>
                </div>
                <div className="space-y-1">
                  <span className={mutedText}>Saved to</span>
                  <button
                    type="button"
                    onClick={() => setFolderModalItem(selectedDownload)}
                    className={`w-full text-left font-mono text-[11px] truncate block hover:text-[#F97316] transition-colors cursor-pointer ${
                      isLight ? 'text-slate-700' : 'text-slate-300'
                    }`}
                    title="Open folder preview"
                  >
                    {selectedDownload.savePath}
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Status Bar */}
      <footer
        className={`h-7 shrink-0 border-t px-3.5 flex items-center justify-between text-[11px] ${toolbarBg} ${mutedText}`}
      >
        <div className="flex items-center gap-3 tabular-nums">
          <span className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                activeDownloadCount > 0 ? 'bg-[#F97316] animate-pulse' : 'bg-[#22C55E]'
              }`}
            />
            <ArrowDown className="w-3 h-3 text-[#F97316]" />
            <span className="font-medium">
              {activeDownloadCount > 0 ? formatSpeed(totalSpeedBps) : '0.0 MB/s'}
            </span>
            <span>·</span>
            <span>{activeDownloadCount} active</span>
          </span>
          {settings.globalSpeedLimitBps && (
            <span className="px-1.5 py-0.2 rounded bg-[#F97316]/12 text-[#F97316] text-[10px] font-medium">
              Cap: {formatSpeed(settings.globalSpeedLimitBps)}
            </span>
          )}
        </div>

        <div className="font-mono text-[11px]">
          ConnectLn Fetch {settings.engineVersion} · engine {settings.engineVersion}
        </div>
      </footer>

      {/* Modals */}
      {showAddModal && (
        <AddDownloadModal
          isLight={isLight}
          defaultSavePath={settings.defaultSavePath}
          defaultMaxConnections={settings.defaultMaxConnections}
          onClose={() => setShowAddModal(false)}
          onAdd={handleAddDownload}
        />
      )}

      {folderModalItem && (
        <ShowInFolderModal
          item={folderModalItem}
          isLight={isLight}
          onClose={() => setFolderModalItem(null)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          isLight={isLight}
          onClose={() => setShowSettingsModal(false)}
          onSave={handleSaveSettings}
        />
      )}

      {previewCloudFile && (
        <StreamPreviewModal
          file={previewCloudFile}
          isLight={isLight}
          onClose={() => setPreviewCloudFile(null)}
          onSendToQueue={(file) => void handleSendCloudFileToQueue(file)}
        />
      )}
    </div>
  );
}
