'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ChevronDown,
  ChevronRight,
  Cloud,
  FolderPlus,
  Folder,
  Link2,
  Loader2,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { formatBytes } from '@/lib/format';
import type { CloudFetchState, CloudFile, CloudFolder } from '@/lib/types';
import { CategoryIcon } from './ConnectLnIcons';

export function CloudFetchView({
  cloudFetch,
  isLight,
  onFetchUrl,
  onCreateFolder,
  onDeleteFolder,
  onDeleteFile,
  onSendFileToQueue,
  onSendFolderToQueue,
  onPreviewFile,
}: {
  cloudFetch: CloudFetchState;
  isLight: boolean;
  onFetchUrl: (url: string) => Promise<{ error?: string }>;
  onCreateFolder: (name: string) => Promise<void>;
  onDeleteFolder: (folderId: string) => Promise<void>;
  onDeleteFile: (folderId: string, fileId: string) => Promise<void>;
  onSendFileToQueue: (file: CloudFile) => Promise<void>;
  onSendFolderToQueue: (folder: CloudFolder) => Promise<void>;
  onPreviewFile: (file: CloudFile) => void;
}) {
  const [linkInput, setLinkInput] = useState('');
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [cloudSearch, setCloudSearch] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const f of cloudFetch.folders) {
      initial[f.id] = true;
    }
    return initial;
  });
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const usedPct = Math.min(100, (cloudFetch.usedBytes / Math.max(1, cloudFetch.quotaBytes)) * 100);

  const filteredFolders = useMemo(() => {
    const q = cloudSearch.trim().toLowerCase();
    if (!q) return cloudFetch.folders;
    return cloudFetch.folders.filter(
      (folder) =>
        folder.name.toLowerCase().includes(q) ||
        folder.files.some((file) => file.name.toLowerCase().includes(q))
    );
  }, [cloudFetch.folders, cloudSearch]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleFetchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkInput.trim()) return;
    setFetching(true);
    setFetchError(null);
    const res = await onFetchUrl(linkInput.trim());
    setFetching(false);
    if (res.error) {
      setFetchError(res.error);
    } else {
      setLinkInput('');
    }
  };

  const handleCreateFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await onCreateFolder(newFolderName.trim());
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const triggerQueueNotice = (label: string) => {
    setQueuedNotice(`Sent "${label}" to ConnectLn Fetch multi-segment queue`);
    setTimeout(() => setQueuedNotice(null), 2600);
  };

  const cardClass = isLight
    ? 'bg-white border-slate-200'
    : 'bg-[#151820] border-[#252A36]';
  const subCardClass = isLight
    ? 'bg-slate-50 border-slate-200'
    : 'bg-[#1A1E28] border-[#252A36]';
  const inputClass = isLight
    ? 'bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400'
    : 'bg-[#111318] border-[#252A36] text-slate-100 placeholder:text-slate-500';

  return (
    <div className="h-full overflow-y-auto connectln-scroll p-5 space-y-5">
      {/* Cloud Link Box & Quota Header */}
      <div className={`rounded-xl border p-4 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F97316]/15 text-[#F97316] flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold">ConnectLn Cloud Vault</h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-[#3B82F6]/15 text-[#3B82F6]">
                  Edge Cache Ready
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Fetch magnets or HTTP links into ConnectLn Cloud Vault first, then pull at full speed with ConnectLn Fetch.
              </p>
            </div>
          </div>

          {/* Storage Quota Meter (1.58 GB / 2.00 GB) */}
          <div className={`min-w-[230px] rounded-lg border px-3.5 py-2.5 ${subCardClass}`}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-medium">Cloud Storage</span>
              <span className="font-semibold tabular-nums">
                {formatBytes(cloudFetch.usedBytes, 2)} / {formatBytes(cloudFetch.quotaBytes, 2)}
              </span>
            </div>
            <div className={`h-2 rounded-full overflow-hidden ${isLight ? 'bg-slate-200' : 'bg-[#111318]'}`}>
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  usedPct > 88 ? 'bg-[#F97316]' : 'bg-[#3B82F6]'
                }`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Link / Magnet Input Bar */}
        <form onSubmit={handleFetchSubmit} className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[240px]">
            <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              placeholder="Paste magnet:?xt=urn:btih:... or direct archive URL to fetch into cloud"
              className={`w-full pl-9 pr-3 py-2 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputClass}`}
            />
          </div>
          <button
            type="submit"
            disabled={fetching}
            className="px-4 py-2 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {fetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Fetch to Cloud
          </button>
          <button
            type="button"
            onClick={() =>
              setLinkInput('magnet:?xt=urn:btih:9f84c2a1e4d0&dn=ArchLinux_2026_11_x86_64')
            }
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              isLight
                ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                : 'border-[#252A36] text-slate-300 hover:bg-white/5'
            }`}
          >
            Sample Magnet
          </button>
        </form>

        {fetchError && (
          <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2">
            {fetchError}
          </div>
        )}

        {queuedNotice && (
          <div className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-3 py-2 flex items-center justify-between">
            <span>{queuedNotice}</span>
          </div>
        )}
      </div>

      {/* Folder Toolbar: + Create Folder & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewFolder((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isLight
                ? 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                : 'bg-[#1A1E28] border-[#252A36] hover:bg-[#222735] text-slate-200'
            }`}
          >
            <FolderPlus className="w-3.5 h-3.5 text-[#F97316]" />
            + Create Folder
          </button>
          <span className="text-xs text-slate-400 tabular-nums">
            {filteredFolders.length} {filteredFolders.length === 1 ? 'folder' : 'folders'}
          </span>
        </div>

        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={cloudSearch}
            onChange={(e) => setCloudSearch(e.target.value)}
            placeholder="Filter cloud folders or files..."
            className={`w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputClass}`}
          />
        </div>
      </div>

      {showNewFolder && (
        <form
          onSubmit={handleCreateFolderSubmit}
          className={`rounded-lg border p-3 flex items-center gap-2 ${cardClass}`}
        >
          <Folder className="w-4 h-4 text-[#F97316] shrink-0" />
          <input
            type="text"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Folder name (e.g. Debian_Live_Images)"
            autoFocus
            className={`flex-1 px-3 py-1.5 text-xs rounded-lg border focus:outline-none focus:border-[#F97316] ${inputClass}`}
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold"
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setShowNewFolder(false)}
            className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Folder List */}
      <div className="space-y-3">
        {filteredFolders.length === 0 ? (
          <div className={`rounded-xl border p-8 text-center text-xs text-slate-400 ${cardClass}`}>
            No cloud folders match your filter. Paste a magnet or URL above to fetch into ConnectLn Cloud Vault.
          </div>
        ) : (
          filteredFolders.map((folder) => {
            const isExpanded = expandedIds[folder.id] ?? true;
            return (
              <div key={folder.id} className={`rounded-xl border overflow-hidden ${cardClass}`}>
                {/* Folder Header */}
                <div
                  className={`px-4 py-3 flex items-center justify-between gap-3 ${
                    isLight ? 'bg-slate-50/70' : 'bg-[#1A1E28]/80'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(folder.id)}
                    className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <Folder className="w-4 h-4 text-[#F97316] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{folder.name}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {folder.files.length} {folder.files.length === 1 ? 'file' : 'files'} ·{' '}
                        {formatBytes(folder.totalBytes)} · Cached {folder.createdAt}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {folder.files.length > 0 && (
                      <button
                        type="button"
                        onClick={async () => {
                          await onSendFolderToQueue(folder);
                          triggerQueueNotice(folder.name);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F97316]/15 text-[#F97316] hover:bg-[#F97316] hover:text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                        Send Folder to Queue
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void onDeleteFolder(folder.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      title="Delete folder & reclaim quota"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Files inside Folder */}
                {isExpanded && (
                  <div
                    className={`divide-y ${
                      isLight ? 'divide-slate-200 border-t border-slate-200' : 'divide-[#252A36] border-t border-[#252A36]'
                    }`}
                  >
                    {folder.files.length === 0 ? (
                      <div className="px-4 py-3 text-[11px] text-slate-500 italic">
                        Empty folder — ready for fetched assets.
                      </div>
                    ) : (
                      folder.files.map((file) => (
                        <div
                          key={file.id}
                          className={`px-4 py-2.5 pl-10 flex items-center justify-between gap-3 transition-colors ${
                            isLight ? 'hover:bg-slate-50' : 'hover:bg-[#1A1E28]/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-md bg-[#3B82F6]/12 text-[#3B82F6] flex items-center justify-center shrink-0">
                              <CategoryIcon category={file.category} className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">{file.name}</div>
                              <div className="text-[11px] text-slate-400 tabular-nums">
                                {formatBytes(file.sizeBytes)} · {file.category}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {file.streamable && (
                              <button
                                type="button"
                                onClick={() => onPreviewFile(file)}
                                className="px-2.5 py-1 rounded-md bg-[#22C55E]/15 text-[#22C55E] hover:bg-[#22C55E]/25 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                              >
                                <Play className="w-3 h-3" />
                                Stream
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await onSendFileToQueue(file);
                                triggerQueueNotice(file.name);
                              }}
                              className="px-2.5 py-1 rounded-md bg-[#F97316] hover:bg-[#EA580C] text-white text-[11px] font-semibold flex items-center gap-1 transition-colors"
                            >
                              <ArrowDownToLine className="w-3 h-3" />
                              Send to Fetch Queue
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteFile(folder.id, file.id)}
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                              title="Remove file"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
