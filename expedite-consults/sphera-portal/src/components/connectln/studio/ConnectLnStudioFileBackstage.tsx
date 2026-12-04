"use client"

import React, { useMemo, useState } from "react"
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCheck2,
  FileCode2,
  FilePlus2,
  FolderOpen,
  History,
  Home,
  Info,
  Link2,
  Lock,
  MoreHorizontal,
  Presentation,
  Printer,
  Receipt,
  RotateCcw,
  Save,
  SaveAll,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Table2,
  Trash2,
  Unlock,
  Upload,
  XCircle,
} from "lucide-react"

export type StudioBackstageSection =
  | "home"
  | "new"
  | "open"
  | "info"
  | "save"
  | "save_as"
  | "save_pdf"
  | "history"
  | "print"
  | "share"
  | "share_pdf_link"
  | "export"
  | "more"

export interface StudioBackstageItemSummary {
  id: string
  title: string
  category: string
  authorName: string
  createdAt: string
  updatedAt: string
  starred?: boolean
  metaLine: string
}

export interface StudioBackstageTemplateSummary {
  id: string
  name: string
  category: string
  description: string
}

export interface StudioBackstageSnapshotSummary {
  id: string
  label: string
  createdAt: string
}

export interface StudioBackstageExportOption {
  kind: string
  ext: string
  title: string
  badge: string
  desc: string
  recommended?: boolean
}

interface ConnectLnStudioFileBackstageProps {
  app: "sheets" | "slides"
  activeSection: StudioBackstageSection
  onChangeSection: (section: StudioBackstageSection) => void
  onBackToEditor: () => void
  hasOpenItem: boolean
  activeItem: StudioBackstageItemSummary | null
  items: StudioBackstageItemSummary[]
  templates: StudioBackstageTemplateSummary[]
  snapshots: StudioBackstageSnapshotSummary[]
  properties: Array<[string, string]>
  exportOptions: StudioBackstageExportOption[]
  savedLabel: string
  isReadOnly: boolean
  onToggleReadOnly: () => void
  onSelectItem: (id: string) => void
  onToggleStarItem: (id: string) => void
  onCreateFromTemplate: (templateId: string) => void
  onTriggerOpenLocalFile: () => void
  onSaveNow: () => void
  onSaveAsCopyInVault: (newTitle: string, newCategory: string) => void
  onExportAs: (kind: string, customFileName?: string) => void
  onSaveSnapshot: (label?: string) => void
  onRestoreSnapshot: (snapId: string) => void
  onDeleteSnapshot: (snapId: string) => void
  onOpenPrintModal: () => void
  onShareToFeed?: () => void
  onSecondaryAction?: { label: string; description: string; onClick: () => void }
  onCopyShareLink: (asPdfLink?: boolean) => void
  onCloseItem: () => void
  onDuplicateItem: () => void
  onDeleteItem: () => void
  isDesktopApp: boolean
  canInstallDesktopApp: boolean
  linkedDiskFileName?: string | null
  onInstallDesktopApp: () => void
}

function safeFileSlug(title: string): string {
  const clean = (title || "connectln-file")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return clean || "connectln-file"
}

export function ConnectLnStudioFileBackstage({
  app,
  activeSection,
  onChangeSection,
  onBackToEditor,
  hasOpenItem,
  activeItem,
  items,
  templates,
  snapshots,
  properties,
  exportOptions,
  savedLabel,
  isReadOnly,
  onToggleReadOnly,
  onSelectItem,
  onToggleStarItem,
  onCreateFromTemplate,
  onTriggerOpenLocalFile,
  onSaveNow,
  onSaveAsCopyInVault,
  onExportAs,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onOpenPrintModal,
  onShareToFeed,
  onSecondaryAction,
  onCopyShareLink,
  onCloseItem,
  onDuplicateItem,
  onDeleteItem,
  isDesktopApp,
  canInstallDesktopApp,
  linkedDiskFileName,
  onInstallDesktopApp,
}: ConnectLnStudioFileBackstageProps) {
  const isSheets = app === "sheets"
  const nativeExt = isSheets ? ".clnsheet" : ".clnslide"
  const isoExt = isSheets ? ".ods" : ".odp"
  const msBlockedExt = isSheets ? ".xlsx" : ".pptx"
  const msBlockedApp = isSheets ? "Microsoft Excel" : "Microsoft PowerPoint"
  const appTitle = isSheets ? "ConnectLn Forge Sheets" : "ConnectLn Forge Slides"
  const itemNoun = isSheets ? "Workbook" : "Presentation"
  const activeBg = isSheets ? "bg-[#107C41]" : "bg-[#C84B28]"
  const activeHoverBg = isSheets ? "hover:bg-[#14934E]" : "hover:bg-[#DE5832]"
  const accentText = isSheets ? "text-emerald-300" : "text-orange-300"
  const accentBorder = isSheets ? "border-emerald-400/40" : "border-orange-400/40"
  const AppIcon = isSheets ? Table2 : Presentation

  const categories = isSheets
    ? ["General", "Finance", "Estimating", "Workforce", "Operations", "Budget", "Analytics"]
    : ["Presentation", "Executive Pitch", "Project Proposal", "Quarterly Review", "Training", "Operations"]

  const [recentFilter, setRecentFilter] = useState<"recent" | "favorites">("recent")
  const [saveAsName, setSaveAsName] = useState(activeItem?.title || `Untitled ${itemNoun}`)
  const [saveAsCategory, setSaveAsCategory] = useState(activeItem?.category || categories[0])
  const [saveAsFormat, setSaveAsFormat] = useState<string>(exportOptions[0]?.kind || (isSheets ? "clnsheet" : "clnslide"))
  const [checkpointLabel, setCheckpointLabel] = useState("")
  const [saveConfirmation, setSaveConfirmation] = useState<string | null>(null)

  React.useEffect(() => {
    if (activeItem) {
      setSaveAsName(activeItem.title || `Untitled ${itemNoun}`)
      setSaveAsCategory(activeItem.category || categories[0])
    }
  }, [activeItem?.id, activeItem?.title, activeItem?.category])

  const listedItems = useMemo(() => {
    const sorted = [...items].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    return recentFilter === "favorites" ? sorted.filter((i) => i.starred) : sorted
  }, [items, recentFilter])

  const slug = safeFileSlug(activeItem?.title || saveAsName)

  const triggerQuickSave = () => {
    if (!hasOpenItem) return
    onSaveNow()
    setSaveConfirmation(
      `Saved "${activeItem?.title || itemNoun}${nativeExt}" to ConnectLn Vault at ${new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`
    )
    window.setTimeout(() => setSaveConfirmation(null), 4000)
  }

  const navBtnClass = (isActive: boolean, disabled = false) =>
    `w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold transition-colors rounded-lg ${
      disabled
        ? "text-zinc-500 cursor-not-allowed opacity-50"
        : isActive
        ? `${activeBg} text-white font-bold shadow-xs cursor-pointer`
        : "text-zinc-200 hover:bg-white/10 hover:text-white cursor-pointer"
    }`

  const selectedSaveFormatMeta =
    exportOptions.find((o) => o.kind === saveAsFormat) || exportOptions[0]

  return (
    <div
      data-testid={`connectln-${app}-file-backstage`}
      className="flex flex-col md:flex-row min-h-[680px] rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 bg-[#1B1F27] text-white overflow-hidden shadow-lg"
    >
      {/* Left Backstage Navigation Rail */}
      <aside className="w-full md:w-56 shrink-0 bg-[#14171E] border-b md:border-b-0 md:border-r border-white/10 p-2.5 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="flex items-center justify-between px-1.5 pb-2 mb-1 border-b border-white/10">
            <button
              type="button"
              data-testid={`${app}-backstage-back-btn`}
              disabled={!hasOpenItem}
              onClick={onBackToEditor}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-bold transition ${
                hasOpenItem
                  ? "border-white/25 text-white hover:bg-white/10 cursor-pointer"
                  : "border-white/10 text-zinc-500 cursor-not-allowed"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{hasOpenItem ? "Back" : `No ${itemNoun}`}</span>
            </button>
            <span className={`inline-flex items-center gap-1 text-[10px] font-extrabold ${accentText} tracking-wide`}>
              <img
                src="/brand/connectln-icon-256.png"
                alt="ConnectLn"
                className="h-4 w-4 rounded-xs object-cover"
              />
              {nativeExt}
            </span>
          </div>

          <button type="button" data-testid={`${app}-backstage-nav-home`} onClick={() => onChangeSection("home")} className={navBtnClass(activeSection === "home")}>
            <Home className="h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-new`} onClick={() => onChangeSection("new")} className={navBtnClass(activeSection === "new")}>
            <FilePlus2 className="h-4 w-4 shrink-0" />
            <span>New</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-open`} onClick={() => onChangeSection("open")} className={navBtnClass(activeSection === "open")}>
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Open</span>
          </button>

          <div className="my-2 border-t border-white/10" />

          <button type="button" data-testid={`${app}-backstage-nav-info`} disabled={!hasOpenItem} onClick={() => onChangeSection("info")} className={navBtnClass(activeSection === "info", !hasOpenItem)}>
            <Info className="h-4 w-4 shrink-0" />
            <span>Info</span>
          </button>
          <button
            type="button"
            data-testid={`${app}-backstage-nav-save`}
            disabled={!hasOpenItem}
            onClick={() => {
              onChangeSection("save")
              triggerQuickSave()
            }}
            className={navBtnClass(activeSection === "save", !hasOpenItem)}
          >
            <Save className="h-4 w-4 shrink-0" />
            <span>Save</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-save-as`} disabled={!hasOpenItem} onClick={() => onChangeSection("save_as")} className={navBtnClass(activeSection === "save_as", !hasOpenItem)}>
            <SaveAll className="h-4 w-4 shrink-0" />
            <span>Save As</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-save-pdf`} disabled={!hasOpenItem} onClick={() => onChangeSection("save_pdf")} className={navBtnClass(activeSection === "save_pdf", !hasOpenItem)}>
            <FileCheck2 className="h-4 w-4 shrink-0" />
            <span>Save as ConnectLn PDF</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-history`} disabled={!hasOpenItem} onClick={() => onChangeSection("history")} className={navBtnClass(activeSection === "history", !hasOpenItem)}>
            <History className="h-4 w-4 shrink-0" />
            <span>History</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-print`} disabled={!hasOpenItem} onClick={() => onChangeSection("print")} className={navBtnClass(activeSection === "print", !hasOpenItem)}>
            <Printer className="h-4 w-4 shrink-0" />
            <span>Print</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-share`} disabled={!hasOpenItem} onClick={() => onChangeSection("share")} className={navBtnClass(activeSection === "share", !hasOpenItem)}>
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Share</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-share-pdf-link`} disabled={!hasOpenItem} onClick={() => onChangeSection("share_pdf_link")} className={navBtnClass(activeSection === "share_pdf_link", !hasOpenItem)}>
            <Link2 className="h-4 w-4 shrink-0" />
            <span>Share as PDF Link</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-export`} disabled={!hasOpenItem} onClick={() => onChangeSection("export")} className={navBtnClass(activeSection === "export", !hasOpenItem)}>
            <Download className="h-4 w-4 shrink-0" />
            <span>Export</span>
          </button>
          <button type="button" data-testid={`${app}-backstage-nav-close`} disabled={!hasOpenItem} onClick={onCloseItem} className={navBtnClass(false, !hasOpenItem)}>
            <XCircle className="h-4 w-4 shrink-0" />
            <span>Close</span>
          </button>

          <div className="my-2 border-t border-white/10" />

          <button type="button" data-testid={`${app}-backstage-nav-more`} disabled={!hasOpenItem} onClick={() => onChangeSection("more")} className={navBtnClass(activeSection === "more", !hasOpenItem)}>
            <MoreHorizontal className="h-4 w-4 shrink-0" />
            <span>More...</span>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 px-2 text-[10px] text-zinc-400 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>100% Microsoft-Free</span>
          </div>
          <p className="leading-snug">
            Native <code className={accentText}>{nativeExt}</code> + ISO{" "}
            <code className={accentText}>{isoExt}</code> &amp; PDF. Zero Microsoft{" "}
            <code>{msBlockedExt}</code> dependency.
          </p>
        </div>
      </aside>

      {/* Right Content Canvas */}
      <main className="flex-1 min-w-0 bg-[#232730] p-5 sm:p-7 overflow-y-auto">
        {saveConfirmation && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{saveConfirmation}</span>
          </div>
        )}

        {/* HOME */}
        {activeSection === "home" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-white">{appTitle}</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Create, save, share, and present in ConnectLn&apos;s native{" "}
                  <span className={`font-mono ${accentText}`}>{nativeExt}</span> format — no {msBlockedApp} required.
                </p>
              </div>
              {hasOpenItem && activeItem && (
                <button
                  type="button"
                  onClick={onBackToEditor}
                  className={`inline-flex items-center gap-1.5 rounded-xl ${activeBg} ${activeHoverBg} px-3.5 py-2 text-xs font-bold text-white cursor-pointer`}
                >
                  <AppIcon className="h-3.5 w-3.5" />
                  Resume &ldquo;{activeItem.title}&rdquo;
                </button>
              )}
            </div>

            {/* OS Native Double-Click Association Banner */}
            <div
              data-testid={`${app}-backstage-desktop-banner`}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                isDesktopApp
                  ? "border-emerald-400/35 bg-emerald-950/25"
                  : `${accentBorder} bg-gradient-to-r from-[#0B1F3A] to-[#1D2432]`
              }`}
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-extrabold text-white flex items-center gap-2 flex-wrap">
                  <img
                    src="/brand/connectln-icon-256.png"
                    alt="ConnectLn"
                    className="h-4 w-4 rounded-xs object-cover shrink-0"
                  />
                  {isDesktopApp
                    ? `ConnectLn Desktop App Active — Double-Click ${nativeExt} Enabled`
                    : `Open ${nativeExt} Files Directly by Double-Clicking (No ${msBlockedApp})`}
                  {linkedDiskFileName && (
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-mono text-emerald-200">
                      Disk Linked: {linkedDiskFileName}
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  {isDesktopApp
                    ? `ConnectLn is installed as a standalone desktop app and registered as the native OS handler for ${nativeExt} files — double-click any ${nativeExt} file on your computer to open it straight in ${appTitle}.`
                    : `Install ConnectLn as a standalone desktop app once (via Chrome or Edge) so Windows & macOS automatically open ${nativeExt} files directly inside ConnectLn without asking for ${msBlockedApp}.`}
                </p>
              </div>
              {!isDesktopApp && (
                <button
                  type="button"
                  data-testid={`${app}-backstage-install-btn`}
                  onClick={onInstallDesktopApp}
                  className={`inline-flex items-center gap-1.5 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2 text-xs font-extrabold text-white shrink-0 shadow-xs cursor-pointer`}
                >
                  <Download className="h-3.5 w-3.5" />
                  {canInstallDesktopApp ? "Install ConnectLn App (1-Click)" : "Install ConnectLn App"}
                </button>
              )}
            </div>

            {/* New Templates Row */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">New</h3>
                <button
                  type="button"
                  onClick={() => onChangeSection("new")}
                  className={`text-xs font-semibold ${accentText} hover:underline cursor-pointer`}
                >
                  More templates →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {templates.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl.id)}
                    className="group text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-white/40 p-3 transition cursor-pointer flex flex-col gap-2.5"
                  >
                    <div className="h-24 rounded-lg bg-white text-[#0B1F3A] p-2.5 flex flex-col justify-between shadow-inner overflow-hidden">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-zinc-600">
                        {tpl.category}
                      </span>
                      <div className="space-y-1">
                        <div className="h-1.5 w-4/5 rounded bg-slate-800/80" />
                        <div className="h-1 w-full rounded bg-slate-300" />
                        <div className="h-1 w-3/4 rounded bg-slate-300" />
                      </div>
                      <span className="text-[8.5px] font-mono text-slate-400">{nativeExt}</span>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{tpl.name}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent & Favorites */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-4 border-b border-white/10 pb-2">
                <button
                  type="button"
                  onClick={() => setRecentFilter("recent")}
                  className={`text-xs font-bold pb-1.5 border-b-2 transition cursor-pointer ${
                    recentFilter === "recent"
                      ? "border-white text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Recent ({items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRecentFilter("favorites")}
                  className={`text-xs font-bold pb-1.5 border-b-2 transition cursor-pointer ${
                    recentFilter === "favorites"
                      ? "border-white text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Favorites ({items.filter((i) => i.starred).length})
                </button>
              </div>

              <div className="space-y-1">
                {listedItems.map((it) => {
                  const isCurrent = hasOpenItem && activeItem?.id === it.id
                  return (
                    <div
                      key={it.id}
                      onClick={() => onSelectItem(it.id)}
                      className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition cursor-pointer ${
                        isCurrent
                          ? `bg-white/10 border ${accentBorder}`
                          : "hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-8 w-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                          <AppIcon className={`h-4 w-4 ${accentText}`} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {it.title}
                            <span className={`ml-1.5 text-[10px] font-mono ${accentText}`}>{nativeExt}</span>
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            ConnectLn Vault · {it.metaLine}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-[11px] text-zinc-400 hidden sm:inline">
                          {new Date(it.updatedAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onToggleStarItem(it.id)
                          }}
                          className="p-1 rounded hover:bg-white/10 cursor-pointer"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              it.starred ? "fill-amber-400 text-amber-400" : "text-zinc-500"
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* NEW */}
        {activeSection === "new" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-white">New ConnectLn {itemNoun}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Start blank or choose a template — saved natively as <code className={accentText}>{nativeExt}</code>.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onCreateFromTemplate(tpl.id)}
                  className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-white/40 p-4 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-zinc-200">
                      {tpl.category}
                    </span>
                    <span className={`text-[10px] font-mono ${accentText}`}>{nativeExt}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white">{tpl.name}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* OPEN */}
        {activeSection === "open" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-white">Open {itemNoun}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Open from ConnectLn Vault or browse your computer for <code className={accentText}>{nativeExt}</code>{" "}
                {isSheets ? "(.clnsheet, .csv, .json)" : "(.clnslide, .json)"} files.
              </p>
            </div>
            <div className={`rounded-xl border border-dashed ${accentBorder} bg-[#1B1F27] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">Open from This Computer</p>
                <p className="text-xs text-zinc-300">
                  Losslessly re-opens ConnectLn <code className={accentText}>{nativeExt}</code> files and links them so <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-[10px]">Ctrl+S</kbd> saves directly back to disk.
                </p>
              </div>
              <button
                type="button"
                data-testid={`${app}-backstage-browse-btn`}
                onClick={onTriggerOpenLocalFile}
                className={`inline-flex items-center gap-2 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2.5 text-xs font-bold text-white shrink-0 cursor-pointer`}
              >
                <Upload className="h-4 w-4" />
                Browse Computer
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                ConnectLn Vault ({items.length})
              </h3>
              <div className="space-y-1.5">
                {items.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onSelectItem(it.id)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1B1F27] hover:border-white/35 px-3.5 py-2.5 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppIcon className={`h-4 w-4 ${accentText} shrink-0`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {it.title} <span className={`font-mono ${accentText}`}>{nativeExt}</span>
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">{it.metaLine}</p>
                      </div>
                    </div>
                    <span className={`text-[11px] font-semibold ${accentText} shrink-0`}>Open →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* INFO */}
        {activeSection === "info" && activeItem && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-white">{itemNoun} Info</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {activeItem.title} · <span className={`font-mono ${accentText}`}>{slug}{nativeExt}</span>
              </p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      {isReadOnly ? <Lock className="h-4 w-4 text-amber-400" /> : <Unlock className="h-4 w-4 text-emerald-400" />}
                      Protect {itemNoun}
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {isReadOnly ? "Read-only lock enabled." : "Unlocked for editing."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleReadOnly}
                    className="rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white shrink-0 cursor-pointer"
                  >
                    {isReadOnly ? "Unlock" : "Lock Read-Only"}
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Format Sovereignty
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Stored as native ConnectLn <code className={accentText}>{nativeExt}</code> — zero {msBlockedApp} (<code>{msBlockedExt}</code>) dependency.
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 shrink-0">
                    Verified
                  </span>
                </div>

                {onSecondaryAction && (
                  <div className="rounded-xl border border-white/15 bg-[#1B1F27] p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Receipt className={`h-4 w-4 ${accentText}`} />
                        {onSecondaryAction.label}
                      </p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{onSecondaryAction.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={onSecondaryAction.onClick}
                      className={`rounded-lg ${activeBg} ${activeHoverBg} px-3 py-1.5 text-xs font-bold text-white shrink-0 cursor-pointer`}
                    >
                      Launch
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">Properties</h3>
                <dl className="divide-y divide-white/10 text-xs">
                  {[
                    ["Native File Name", `${slug}${nativeExt}`],
                    ["Sync Status", linkedDiskFileName ? `Disk: ${linkedDiskFileName}` : savedLabel],
                    ...properties,
                  ].map(([k, v]) => (
                    <div key={k} className="py-1.5 flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">{k}</dt>
                      <dd className="font-semibold text-white text-right truncate">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* SAVE */}
        {activeSection === "save" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Save {itemNoun}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Saves to ConnectLn Vault &amp; Cloud Sync — and directly to your PC if linked to a <code className={accentText}>{nativeExt}</code> file.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>{activeItem.title} — {savedLabel}</span>
              </div>
              <p className="text-xs text-zinc-300">
                Press <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">Ctrl + S</kbd> anytime to save immediately and capture a checkpoint.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button type="button" onClick={triggerQuickSave} className={`inline-flex items-center gap-2 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2 text-xs font-bold text-white cursor-pointer`}>
                  <Save className="h-4 w-4" />
                  Save Now to ConnectLn Vault
                </button>
                <button type="button" onClick={() => onExportAs(isSheets ? "clnsheet" : "clnslide")} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer">
                  <Download className={`h-4 w-4 ${accentText}`} />
                  Save Copy ({slug}{nativeExt})
                </button>
                <button type="button" onClick={onBackToEditor} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 cursor-pointer">
                  Continue Editing
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SAVE AS */}
        {activeSection === "save_as" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Save As</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Save a renamed copy inside ConnectLn Vault or save to your computer in any 100% Microsoft-free format.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    {itemNoun} Name
                  </label>
                  <input
                    type="text"
                    value={saveAsName}
                    onChange={(e) => setSaveAsName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-white/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    Workspace Category
                  </label>
                  <select
                    value={saveAsCategory}
                    onChange={(e) => setSaveAsCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-white/50"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                  File Format (100% Microsoft-Free — No {msBlockedExt})
                </label>
                <select
                  data-testid={`${app}-backstage-save-as-format`}
                  value={saveAsFormat}
                  onChange={(e) => setSaveAsFormat(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-white/50"
                >
                  {exportOptions.map((opt) => (
                    <option key={opt.kind} value={opt.kind}>
                      {opt.title} — {opt.badge}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const clean = saveAsName.trim() || `${activeItem.title} (Copy)`
                    onSaveAsCopyInVault(clean, saveAsCategory)
                    setSaveConfirmation(`Saved new copy "${clean}${nativeExt}" in ConnectLn Vault`)
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2 text-xs font-bold text-white cursor-pointer`}
                >
                  <SaveAll className="h-4 w-4" />
                  Save Copy in ConnectLn Vault
                </button>
                <button
                  type="button"
                  onClick={() => onExportAs(saveAsFormat, saveAsName.trim() || activeItem.title)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Save to Computer as {selectedSaveFormatMeta?.ext || nativeExt}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SAVE AS PDF */}
        {activeSection === "save_pdf" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Save as ConnectLn PDF</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Export crisp, print-ready ISO PDF output for &ldquo;{activeItem.title}&rdquo; — zero Adobe or Microsoft software needed.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <button
                type="button"
                onClick={onOpenPrintModal}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                <FileCheck2 className="h-4 w-4" />
                Create &amp; Save ConnectLn PDF
              </button>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {activeSection === "history" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Version History</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Capture checkpoints and restore previous versions of &ldquo;{activeItem.title}&rdquo; anytime.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={checkpointLabel}
                onChange={(e) => setCheckpointLabel(e.target.value)}
                placeholder="Checkpoint label (e.g. Q4 Approved Version)"
                className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs text-white outline-none focus:border-white/50"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveSnapshot(checkpointLabel.trim() || undefined)
                  setCheckpointLabel("")
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2 text-xs font-bold text-white cursor-pointer`}
              >
                <Clock className="h-3.5 w-3.5" />
                Save Checkpoint
              </button>
            </div>
            <div className="space-y-2">
              {snapshots.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-6 text-center text-xs text-zinc-400">
                  No saved checkpoints yet. Click <strong>Save Checkpoint</strong> or press <strong>Save</strong> to capture a version.
                </div>
              ) : (
                snapshots.map((snap) => (
                  <div key={snap.id} className="rounded-xl border border-white/10 bg-[#1B1F27] p-3.5 flex items-center justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{snap.label}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">{new Date(snap.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreSnapshot(snap.id)
                          onBackToEditor()
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        className="rounded-lg border border-white/15 hover:border-rose-400 hover:text-rose-300 p-1.5 text-zinc-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* PRINT */}
        {activeSection === "print" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Print {itemNoun}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Preview layout, scaling, handouts, and page setup before printing.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5">
              <button
                type="button"
                onClick={onOpenPrintModal}
                className={`inline-flex items-center gap-2 rounded-xl ${activeBg} ${activeHoverBg} px-5 py-2.5 text-xs font-bold text-white cursor-pointer`}
              >
                <Printer className="h-4 w-4" />
                Open Print Preview &amp; Print
              </button>
            </div>
          </div>
        )}

        {/* SHARE */}
        {activeSection === "share" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Share {itemNoun}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Share directly across ConnectLn without sending proprietary Microsoft attachments.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {onShareToFeed && (
                <button type="button" onClick={onShareToFeed} className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-white/40 p-4 space-y-1.5 cursor-pointer">
                  <Share2 className={`h-5 w-5 ${accentText}`} />
                  <p className="text-xs font-bold text-white">Publish to ConnectLn Feed</p>
                  <p className="text-[11px] text-zinc-400">Share a formatted summary card to your network.</p>
                </button>
              )}
              <button type="button" onClick={() => onCopyShareLink(false)} className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-emerald-400 p-4 space-y-1.5 cursor-pointer">
                <Link2 className="h-5 w-5 text-emerald-400" />
                <p className="text-xs font-bold text-white">Copy ConnectLn {app === "sheets" ? "Sheets" : "Slides"} Link</p>
                <p className="text-[11px] text-zinc-400">Copy a direct workspace link to this {itemNoun.toLowerCase()}.</p>
              </button>
              {onSecondaryAction && (
                <button type="button" onClick={onSecondaryAction.onClick} className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-teal-400 p-4 space-y-1.5 cursor-pointer">
                  <Sparkles className="h-5 w-5 text-teal-400" />
                  <p className="text-xs font-bold text-white">{onSecondaryAction.label}</p>
                  <p className="text-[11px] text-zinc-400">{onSecondaryAction.description}</p>
                </button>
              )}
            </div>
          </div>
        )}

        {/* SHARE AS PDF LINK */}
        {activeSection === "share_pdf_link" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Share as ConnectLn PDF Link</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Copy a direct PDF-ready link to &ldquo;{activeItem.title}&rdquo; or export the ISO PDF file.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <div className={`rounded-lg bg-[#14171E] border border-white/10 px-3 py-2 text-xs font-mono ${accentText} break-all`}>
                {`${typeof window !== "undefined" ? window.location.origin : "https://conectln.com"}/connectin?tab=${app}&item=${encodeURIComponent(activeItem.id)}&view=pdf`}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={() => onCopyShareLink(true)} className={`inline-flex items-center gap-2 rounded-xl ${activeBg} ${activeHoverBg} px-4 py-2 text-xs font-bold text-white cursor-pointer`}>
                  <Copy className="h-4 w-4" />
                  Copy ConnectLn PDF Link
                </button>
                <button type="button" onClick={onOpenPrintModal} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer">
                  <FileCheck2 className="h-4 w-4 text-rose-400" />
                  Download PDF File
                </button>
              </div>
            </div>
          </div>
        )}

        {/* EXPORT */}
        {activeSection === "export" && activeItem && (
          <div className="space-y-5 max-w-3xl">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-white">Export {itemNoun}</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Export in ConnectLn&apos;s own native <code className={accentText}>{nativeExt}</code> format or ISO open standards — zero Microsoft <code>{msBlockedExt}</code>.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[10px] font-extrabold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero Microsoft Extensions
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {exportOptions.map((fmt) => (
                <button
                  key={fmt.kind}
                  type="button"
                  data-testid={`${app}-backstage-export-${fmt.kind}`}
                  onClick={() => onExportAs(fmt.kind)}
                  className={`text-left rounded-xl border ${
                    fmt.recommended ? `${accentBorder} bg-[#17253B]/60` : "border-white/10 bg-[#1B1F27]"
                  } hover:border-white/40 p-4 transition cursor-pointer space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <FileCode2 className={`h-4 w-4 ${accentText} shrink-0`} />
                      {fmt.title}
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-zinc-200 shrink-0">
                      {fmt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 leading-relaxed">{fmt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* MORE */}
        {activeSection === "more" && activeItem && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">More {itemNoun} Options</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Additional controls for &ldquo;{activeItem.title}&rdquo;.
              </p>
            </div>
            <div className="space-y-2.5">
              <button type="button" onClick={onDuplicateItem} className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1F27] hover:border-white/40 px-4 py-3 text-left text-xs font-bold text-white cursor-pointer">
                <span className="flex items-center gap-2">
                  <Copy className={`h-4 w-4 ${accentText}`} />
                  Duplicate {itemNoun} in ConnectLn Vault
                </span>
                <span className="text-zinc-400">Create copy</span>
              </button>
              <button type="button" onClick={onToggleReadOnly} className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1F27] hover:border-amber-400 px-4 py-3 text-left text-xs font-bold text-white cursor-pointer">
                <span className="flex items-center gap-2">
                  {isReadOnly ? <Unlock className="h-4 w-4 text-emerald-400" /> : <Lock className="h-4 w-4 text-amber-400" />}
                  {isReadOnly ? "Disable Read-Only Lock" : "Enable Read-Only Lock"}
                </span>
                <span className="text-zinc-400">{isReadOnly ? "Locked" : "Editable"}</span>
              </button>
              <button type="button" onClick={onDeleteItem} className="w-full flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-950/25 hover:border-rose-400 px-4 py-3 text-left text-xs font-bold text-rose-200 cursor-pointer">
                <span className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-rose-400" />
                  Delete This {itemNoun}
                </span>
                <span className="text-rose-300/80">Remove from Vault</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
