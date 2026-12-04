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
  FileSignature,
  FileText,
  FolderOpen,
  History,
  Home,
  Info,
  Link2,
  Lock,
  Mail,
  MoreHorizontal,
  Printer,
  RotateCcw,
  Save,
  SaveAll,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Upload,
  XCircle,
} from "lucide-react"
import type { DetailedDocStats } from "@/lib/connectln-docs-helpers"
import type {
  DocPageSetup,
  DocSnapshotItem,
  DocTemplateItem,
  StudioDocRecord,
} from "@/lib/connectln-studio-storage"

export type FileBackstageSection =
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

export type NativeDocExportKind = "clndoc" | "odt" | "html" | "md" | "txt" | "print"

interface ConnectLnDocsFileBackstageProps {
  activeSection: FileBackstageSection
  onChangeSection: (section: FileBackstageSection) => void
  onBackToEditor: () => void
  hasOpenDoc: boolean
  activeDoc: StudioDocRecord | null
  docs: StudioDocRecord[]
  templates: DocTemplateItem[]
  stats: DetailedDocStats
  pageSetup: DocPageSetup
  savedLabel: string
  isReadOnly: boolean
  onToggleReadOnly: () => void
  onSelectDoc: (docId: string) => void
  onToggleStarDoc: (docId: string) => void
  onCreateFromTemplate: (tpl: DocTemplateItem) => void
  onCreateTourDoc: () => void
  onTriggerOpenLocalFile: () => void
  onSaveNow: () => void
  onSaveAsCopyInVault: (newTitle: string, newCategory: string) => void
  onExportAs: (kind: NativeDocExportKind, customFileName?: string) => void
  onSaveSnapshot: (label?: string) => void
  onRestoreSnapshot: (snap: DocSnapshotItem) => void
  onDeleteSnapshot: (snapId: string) => void
  onOpenPrintModal: () => void
  onShareToFeed?: () => void
  onSendToSign?: () => void
  onCopyShareLink: (asPdfLink?: boolean) => void
  onShareViaMail: () => void
  onCloseDocument: () => void
  onDuplicateDoc: () => void
  onDeleteDoc: () => void
  onResetPageSetup: () => void
  isDesktopApp: boolean
  canInstallDesktopApp: boolean
  linkedDiskFileName?: string | null
  onInstallDesktopApp: () => void
  isPasswordEncrypted?: boolean
  onSetDocPassword?: (password: string) => void
  onClearDocPassword?: () => void
  onQuickPrint?: () => void
  onOpenSheets?: () => void
}

function safeFileSlug(title: string): string {
  const clean = (title || "connectln-document")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  return clean || "connectln-document"
}

const CATEGORIES = [
  "General",
  "Business",
  "Operations",
  "Contract",
  "Proposal",
  "Technical Spec",
  "SOP & Field",
  "Resume",
  "Meeting Notes",
]

export function ConnectLnDocsFileBackstage({
  activeSection,
  onChangeSection,
  onBackToEditor,
  hasOpenDoc,
  activeDoc,
  docs,
  templates,
  stats,
  pageSetup,
  savedLabel,
  isReadOnly,
  onToggleReadOnly,
  onSelectDoc,
  onToggleStarDoc,
  onCreateFromTemplate,
  onCreateTourDoc,
  onTriggerOpenLocalFile,
  onSaveNow,
  onSaveAsCopyInVault,
  onExportAs,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onOpenPrintModal,
  onShareToFeed,
  onSendToSign,
  onCopyShareLink,
  onShareViaMail,
  onCloseDocument,
  onDuplicateDoc,
  onDeleteDoc,
  onResetPageSetup,
  isDesktopApp,
  canInstallDesktopApp,
  linkedDiskFileName,
  onInstallDesktopApp,
  isPasswordEncrypted,
  onSetDocPassword,
  onClearDocPassword,
  onQuickPrint,
  onOpenSheets,
}: ConnectLnDocsFileBackstageProps) {
  const [recentFilter, setRecentFilter] = useState<"recent" | "favorites">("recent")
  const [saveAsName, setSaveAsName] = useState(activeDoc?.title || "Untitled Document")
  const [saveAsCategory, setSaveAsCategory] = useState(activeDoc?.category || "General")
  const [saveAsFormat, setSaveAsFormat] = useState<NativeDocExportKind>("clndoc")
  const [checkpointLabel, setCheckpointLabel] = useState("")
  const [saveConfirmation, setSaveConfirmation] = useState<string | null>(null)
  const [passwordDraft, setPasswordDraft] = useState("")

  React.useEffect(() => {
    if (activeDoc) {
      setSaveAsName(activeDoc.title || "Untitled Document")
      setSaveAsCategory(activeDoc.category || "General")
    }
  }, [activeDoc?.id, activeDoc?.title, activeDoc?.category])

  const listedDocs = useMemo(() => {
    const sorted = [...docs].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    if (recentFilter === "favorites") {
      return sorted.filter((d) => d.starred)
    }
    return sorted
  }, [docs, recentFilter])

  const docSlug = safeFileSlug(activeDoc?.title || saveAsName || "connectln-document")
  const snapshots = activeDoc?.snapshots || []

  const triggerQuickSave = () => {
    if (!hasOpenDoc) return
    onSaveNow()
    setSaveConfirmation(
      `Saved "${activeDoc?.title || "Document"}.clndoc" to ConnectLn Vault at ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    )
    window.setTimeout(() => setSaveConfirmation(null), 4000)
  }

  const navBtnClass = (isActive: boolean, disabled = false) =>
    `w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-semibold transition-colors rounded-lg ${
      disabled
        ? "text-zinc-500 cursor-not-allowed opacity-50"
        : isActive
        ? "bg-[#0B5CAD] text-white font-bold shadow-xs cursor-pointer"
        : "text-zinc-200 hover:bg-white/10 hover:text-white cursor-pointer"
    }`

  return (
    <div
      data-testid="connectln-docs-file-backstage"
      className="flex flex-col md:flex-row min-h-[680px] rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 bg-[#1B1F27] text-white overflow-hidden shadow-lg"
    >
      {/* Left Backstage Navigation Rail (Matches MS Backstage layout, 100% ConnectLn-Native) */}
      <aside className="w-full md:w-56 shrink-0 bg-[#14171E] border-b md:border-b-0 md:border-r border-white/10 p-2.5 flex flex-col justify-between">
        <div className="space-y-1">
          {/* Back Arrow to Editor */}
          <div className="flex items-center justify-between px-1.5 pb-2 mb-1 border-b border-white/10">
            <button
              type="button"
              data-testid="backstage-back-btn"
              disabled={!hasOpenDoc}
              onClick={onBackToEditor}
              title={hasOpenDoc ? "Return to document editor" : "Open or create a document first"}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-bold transition ${
                hasOpenDoc
                  ? "border-white/25 text-white hover:bg-white/10 cursor-pointer"
                  : "border-white/10 text-zinc-500 cursor-not-allowed"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{hasOpenDoc ? "Back" : "No Doc"}</span>
            </button>
            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-sky-300 tracking-wide">
              <img
                src="/brand/connectln-icon-256.png"
                alt="ConnectLn"
                className="h-4 w-4 rounded-xs object-cover"
              />
              .clndoc
            </span>
          </div>

          {/* Primary Group: Home / New / Open */}
          <button
            type="button"
            data-testid="backstage-nav-home"
            onClick={() => onChangeSection("home")}
            className={navBtnClass(activeSection === "home")}
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-new"
            onClick={() => onChangeSection("new")}
            className={navBtnClass(activeSection === "new")}
          >
            <FilePlus2 className="h-4 w-4 shrink-0" />
            <span>New</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-open"
            onClick={() => onChangeSection("open")}
            className={navBtnClass(activeSection === "open")}
          >
            <FolderOpen className="h-4 w-4 shrink-0" />
            <span>Open</span>
          </button>

          <div className="my-2 border-t border-white/10" />

          {/* Document Actions Group */}
          <button
            type="button"
            data-testid="backstage-nav-info"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("info")}
            className={navBtnClass(activeSection === "info", !hasOpenDoc)}
          >
            <Info className="h-4 w-4 shrink-0" />
            <span>Info</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-save"
            disabled={!hasOpenDoc}
            onClick={() => {
              onChangeSection("save")
              triggerQuickSave()
            }}
            className={navBtnClass(activeSection === "save", !hasOpenDoc)}
          >
            <Save className="h-4 w-4 shrink-0" />
            <span>Save</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-save-as"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("save_as")}
            className={navBtnClass(activeSection === "save_as", !hasOpenDoc)}
          >
            <SaveAll className="h-4 w-4 shrink-0" />
            <span>Save As</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-save-pdf"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("save_pdf")}
            className={navBtnClass(activeSection === "save_pdf", !hasOpenDoc)}
          >
            <FileCheck2 className="h-4 w-4 shrink-0" />
            <span>Save as ConnectLn PDF</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-history"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("history")}
            className={navBtnClass(activeSection === "history", !hasOpenDoc)}
          >
            <History className="h-4 w-4 shrink-0" />
            <span>History</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-print"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("print")}
            className={navBtnClass(activeSection === "print", !hasOpenDoc)}
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>Print</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-share"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("share")}
            className={navBtnClass(activeSection === "share", !hasOpenDoc)}
          >
            <Share2 className="h-4 w-4 shrink-0" />
            <span>Share</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-share-pdf-link"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("share_pdf_link")}
            className={navBtnClass(activeSection === "share_pdf_link", !hasOpenDoc)}
          >
            <Link2 className="h-4 w-4 shrink-0" />
            <span>Share as PDF Link</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-export"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("export")}
            className={navBtnClass(activeSection === "export", !hasOpenDoc)}
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export</span>
          </button>
          <button
            type="button"
            data-testid="backstage-nav-close"
            disabled={!hasOpenDoc}
            onClick={onCloseDocument}
            className={navBtnClass(false, !hasOpenDoc)}
          >
            <XCircle className="h-4 w-4 shrink-0" />
            <span>Close</span>
          </button>

          <div className="my-2 border-t border-white/10" />

          <button
            type="button"
            data-testid="backstage-nav-more"
            disabled={!hasOpenDoc}
            onClick={() => onChangeSection("more")}
            className={navBtnClass(activeSection === "more", !hasOpenDoc)}
          >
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
            Native <code className="text-sky-300">.clndoc</code> + ISO{" "}
            <code className="text-sky-300">.odt</code> &amp; PDF. Zero Microsoft{" "}
            <code>.doc</code> dependency.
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
                <h2 className="text-xl font-extrabold text-white">ConnectLn Forge Docs</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Create, save, share, and archive documents in ConnectLn&apos;s native{" "}
                  <span className="font-mono text-sky-300">.clndoc</span> format — no Microsoft Word required.
                </p>
              </div>
              {hasOpenDoc && activeDoc && (
                <button
                  type="button"
                  onClick={onBackToEditor}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Resume &ldquo;{activeDoc.title}&rdquo;
                </button>
              )}
            </div>

            {/* OS Native Double-Click `.clndoc` Association Banner */}
            <div
              data-testid="backstage-desktop-app-banner"
              className={`rounded-xl border p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                isDesktopApp
                  ? "border-emerald-400/35 bg-emerald-950/25"
                  : "border-sky-400/40 bg-gradient-to-r from-[#0B1F3A] to-[#17253B]"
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
                    ? "ConnectLn Desktop App Active — Double-Click .clndoc Enabled"
                    : "Open .clndoc Files Directly by Double-Clicking (Just Like Word)"}
                  {linkedDiskFileName && (
                    <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-mono text-emerald-200">
                      Disk Linked: {linkedDiskFileName}
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  {isDesktopApp
                    ? "ConnectLn is installed as a standalone desktop app and registered as the native OS handler for .clndoc documents — no Word, Excel, or PowerPoint needed."
                    : "Install ConnectLn as a standalone desktop app once (via Chrome or Edge) so Windows & macOS automatically register ConnectLn for .clndoc files — double-clicking any .clndoc opens ConnectLn directly without asking 'Open With Word/Excel'."}
                </p>
              </div>
              {!isDesktopApp && (
                <button
                  type="button"
                  data-testid="backstage-install-desktop-app-btn"
                  onClick={onInstallDesktopApp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2 text-xs font-extrabold text-white shrink-0 shadow-xs cursor-pointer"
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
                  className="text-xs font-semibold text-sky-300 hover:underline cursor-pointer"
                >
                  More templates →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {templates.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl)}
                    className="group text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 p-3 transition cursor-pointer flex flex-col gap-2.5"
                  >
                    <div className="h-24 rounded-lg bg-white text-[#0B1F3A] p-2.5 flex flex-col justify-between shadow-inner overflow-hidden">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#0B5CAD]">
                        {tpl.category}
                      </span>
                      <div className="space-y-1">
                        <div className="h-1.5 w-4/5 rounded bg-slate-800/80" />
                        <div className="h-1 w-full rounded bg-slate-300" />
                        <div className="h-1 w-3/4 rounded bg-slate-300" />
                      </div>
                      <span className="text-[8.5px] font-mono text-slate-400">.clndoc</span>
                    </div>
                    <p className="text-xs font-bold text-white group-hover:text-sky-300 truncate">
                      {tpl.name}
                    </p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onCreateTourDoc}
                  className="group text-left rounded-xl border border-sky-400/30 bg-[#17253B] hover:border-sky-300 p-3 transition cursor-pointer flex flex-col gap-2.5"
                >
                  <div className="h-24 rounded-lg bg-gradient-to-br from-[#0B1F3A] to-[#0B5CAD] text-white p-2.5 flex flex-col justify-between">
                    <Sparkles className="h-4 w-4 text-sky-300" />
                    <span className="text-[10px] font-bold leading-tight">
                      Welcome to ConnectLn Docs
                    </span>
                    <span className="text-[8.5px] font-mono text-sky-200">Quick Tour</span>
                  </div>
                  <p className="text-xs font-bold text-sky-200 group-hover:text-white truncate">
                    Guided Quick Tour
                  </p>
                </button>
              </div>
            </div>

            {/* Recent & Favorites Table */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-4 border-b border-white/10 pb-2">
                <button
                  type="button"
                  onClick={() => setRecentFilter("recent")}
                  className={`text-xs font-bold pb-1.5 border-b-2 transition cursor-pointer ${
                    recentFilter === "recent"
                      ? "border-sky-400 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Recent ({docs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRecentFilter("favorites")}
                  className={`text-xs font-bold pb-1.5 border-b-2 transition cursor-pointer ${
                    recentFilter === "favorites"
                      ? "border-sky-400 text-white"
                      : "border-transparent text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  Favorites ({docs.filter((d) => d.starred).length})
                </button>
              </div>

              <div className="space-y-1">
                {listedDocs.length === 0 ? (
                  <p className="text-xs text-zinc-400 py-6 text-center">
                    No documents in this view yet. Create a new <code className="text-sky-300">.clndoc</code> above or open one from your computer.
                  </p>
                ) : (
                  listedDocs.map((doc) => {
                    const isCurrent = hasOpenDoc && activeDoc?.id === doc.id
                    return (
                      <div
                        key={doc.id}
                        onClick={() => onSelectDoc(doc.id)}
                        className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition cursor-pointer ${
                          isCurrent
                            ? "bg-[#0B5CAD]/25 border border-sky-400/40"
                            : "hover:bg-white/5 border border-transparent"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="h-8 w-8 rounded-lg bg-[#0B5CAD]/25 border border-sky-400/30 flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4 text-sky-300" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">
                              {doc.title || "Untitled Document"}
                              <span className="ml-1.5 text-[10px] font-mono text-sky-300/80">
                                .clndoc
                              </span>
                            </p>
                            <p className="text-[11px] text-zinc-400 truncate">
                              ConnectLn Vault · {doc.category} · {doc.authorName}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[11px] text-zinc-400 hidden sm:inline">
                            {new Date(doc.updatedAt).toLocaleString([], {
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
                              onToggleStarDoc(doc.id)
                            }}
                            title={doc.starred ? "Remove from Favorites" : "Add to Favorites"}
                            className="p-1 rounded hover:bg-white/10 cursor-pointer"
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                doc.starred ? "fill-amber-400 text-amber-400" : "text-zinc-500"
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* NEW */}
        {activeSection === "new" && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-white">New ConnectLn Document</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Start blank or pick a verified ConnectLn template — saved natively as <code className="text-sky-300">.clndoc</code>.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onCreateFromTemplate(tpl)}
                  className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 p-4 transition cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#0B5CAD]/25 border border-sky-400/30 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                      {tpl.category}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">.clndoc</span>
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
              <h2 className="text-xl font-extrabold text-white">Open Document</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Open a document from your ConnectLn Vault or browse your device for{" "}
                <code className="text-sky-300">.clndoc</code>, <code className="text-sky-300">.odt</code>,{" "}
                <code className="text-sky-300">.html</code>, <code className="text-sky-300">.md</code>, or{" "}
                <code className="text-sky-300">.txt</code> files.
              </p>
            </div>

            <div className="rounded-xl border border-dashed border-sky-400/50 bg-[#17253B]/50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-white">Open from This Computer</p>
                <p className="text-xs text-zinc-300">
                  Losslessly re-opens ConnectLn <code className="text-sky-300">.clndoc</code> files (including formatting &amp; history) as well as ISO OpenDocument <code className="text-sky-300">.odt</code>, HTML, Markdown, and Text.
                </p>
              </div>
              <button
                type="button"
                data-testid="backstage-browse-pc-btn"
                onClick={onTriggerOpenLocalFile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2.5 text-xs font-bold text-white shrink-0 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                Browse Computer
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                ConnectLn Vault Documents ({docs.length})
              </h3>
              <div className="space-y-1.5">
                {docs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => onSelectDoc(doc.id)}
                    className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 px-3.5 py-2.5 text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <FileText className="h-4 w-4 text-sky-300 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">
                          {doc.title} <span className="font-mono text-sky-300/80">.clndoc</span>
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {doc.category} · Updated {new Date(doc.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-sky-300 shrink-0">Open →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* INFO */}
        {activeSection === "info" && activeDoc && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-extrabold text-white">Document Info</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {activeDoc.title} · <span className="font-mono text-sky-300">{docSlug}.clndoc</span>
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      {isReadOnly ? (
                        <Lock className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Unlock className="h-4 w-4 text-emerald-400" />
                      )}
                      Protect Document
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      {isReadOnly
                        ? "Read-only protection is active. Editing is locked."
                        : "Unlocked for editing. Enable read-only mode to prevent accidental changes."}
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

                {/* Encrypt with Password (Added from Reference Screenshot 1) */}
                {onSetDocPassword && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-950/20 p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Lock className="h-4 w-4 text-amber-300" />
                          Encrypt with Password
                        </p>
                        <p className="text-[11px] text-zinc-300 mt-0.5">
                          {isPasswordEncrypted
                            ? "Password encryption is enabled. Opening this document requires your password."
                            : "Require a password to open and edit this .clndoc document."}
                        </p>
                      </div>
                      {isPasswordEncrypted && onClearDocPassword && (
                        <button
                          type="button"
                          onClick={onClearDocPassword}
                          className="rounded-lg border border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 px-2.5 py-1 text-[11px] font-bold text-rose-200 cursor-pointer shrink-0"
                        >
                          Remove Password
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        data-testid="backstage-encrypt-password-input"
                        value={passwordDraft}
                        onChange={(e) => setPasswordDraft(e.target.value)}
                        placeholder={isPasswordEncrypted ? "Enter new password..." : "Set document password..."}
                        className="flex-1 rounded-lg border border-white/15 bg-[#14171E] px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        data-testid="backstage-encrypt-password-btn"
                        disabled={!passwordDraft.trim()}
                        onClick={() => {
                          onSetDocPassword(passwordDraft.trim())
                          setPasswordDraft("")
                          setSaveConfirmation("Document encrypted with password")
                        }}
                        className="rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                      >
                        {isPasswordEncrypted ? "Update" : "Encrypt"}
                      </button>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-white flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-sky-400" />
                      Format Sovereignty
                    </p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">
                      Stored as native ConnectLn <code className="text-sky-300">.clndoc</code> — completely independent of Microsoft Word / <code className="text-zinc-300">.doc</code>.
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 shrink-0">
                    Verified
                  </span>
                </div>

                {onSendToSign && (
                  <div className="rounded-xl border border-indigo-400/30 bg-indigo-950/30 p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        <FileSignature className="h-4 w-4 text-indigo-300" />
                        Seal &amp; E-Sign (SHA-256)
                      </p>
                      <p className="text-[11px] text-zinc-300 mt-0.5">
                        Send this document directly to ConnectLn Sign for cryptographic verification.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSendToSign}
                      className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white shrink-0 cursor-pointer"
                    >
                      Send to Sign
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Properties
                </h3>
                <dl className="divide-y divide-white/10 text-xs">
                  {[
                    ["Native File Name", `${docSlug}.clndoc`],
                    ["Format", "ConnectLn Native Document (connectln-doc/v1)"],
                    ["Author", activeDoc.authorName || "ConnectLn Member"],
                    ["Category", activeDoc.category || "General"],
                    ["Sync Status", savedLabel],
                    ["Pages (Est.)", `${stats.estimatedPages}`],
                    ["Words", `${stats.words.toLocaleString()}`],
                    ["Characters", `${stats.charsWithSpaces.toLocaleString()}`],
                    ["Reading Time", `${stats.readingMinutes} min`],
                    ["Saved Versions", `${snapshots.length}`],
                    ["Page Setup", `${pageSetup.paperSize.toUpperCase()} · ${pageSetup.orientation} · ${pageSetup.margins} margins`],
                    ["Created", new Date(activeDoc.createdAt).toLocaleString()],
                    ["Last Modified", new Date(activeDoc.updatedAt).toLocaleString()],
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
        {activeSection === "save" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Save Document</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Your document is saved inside ConnectLn Vault &amp; Cloud Sync, and can also be saved directly to your device as a native <code className="text-sky-300">.clndoc</code> file.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                <CheckCircle2 className="h-5 w-5" />
                <span>{activeDoc.title} — {savedLabel}</span>
              </div>
              <p className="text-xs text-zinc-300">
                Tip: Press <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[11px]">Ctrl + S</kbd> anytime while typing to save immediately and record a timestamped checkpoint.
              </p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={triggerQuickSave}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  Save Now to ConnectLn Vault
                </button>
                <button
                  type="button"
                  onClick={() => onExportAs("clndoc")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Download className="h-4 w-4 text-sky-300" />
                  Download Copy ({docSlug}.clndoc)
                </button>
                <button
                  type="button"
                  onClick={onBackToEditor}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 cursor-pointer"
                >
                  Continue Editing
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SAVE AS */}
        {activeSection === "save_as" && activeDoc && (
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
                    Document Name
                  </label>
                  <input
                    type="text"
                    data-testid="backstage-save-as-name"
                    value={saveAsName}
                    onChange={(e) => setSaveAsName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-sky-400"
                    placeholder="Enter document name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                    Workspace Category
                  </label>
                  <select
                    value={saveAsCategory}
                    onChange={(e) => setSaveAsCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-sky-400"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                  File Format (100% Microsoft-Free — No .doc / .docx)
                </label>
                <select
                  data-testid="backstage-save-as-format"
                  value={saveAsFormat}
                  onChange={(e) => setSaveAsFormat(e.target.value as NativeDocExportKind)}
                  className="w-full rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs font-semibold text-white outline-none focus:border-sky-400"
                >
                  <option value="clndoc">ConnectLn Native Document (*.clndoc) — Recommended (Lossless)</option>
                  <option value="print">ConnectLn PDF (*.pdf) — Universal Print / Share</option>
                  <option value="odt">OpenDocument Text (*.odt) — ISO Open Standard (LibreOffice / Google Docs)</option>
                  <option value="html">Standalone Web Document (*.html) — Opens in Any Browser</option>
                  <option value="md">Markdown (*.md) — Clean Structured Text</option>
                  <option value="txt">Plain Text (*.txt)</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  data-testid="backstage-save-as-vault-btn"
                  onClick={() => {
                    const clean = saveAsName.trim() || `${activeDoc.title} (Copy)`
                    onSaveAsCopyInVault(clean, saveAsCategory)
                    setSaveConfirmation(`Saved new copy "${clean}.clndoc" in ConnectLn Vault`)
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <SaveAll className="h-4 w-4" />
                  Save Copy in ConnectLn Vault
                </button>
                <button
                  type="button"
                  data-testid="backstage-save-as-download-btn"
                  onClick={() => onExportAs(saveAsFormat, saveAsName.trim() || activeDoc.title)}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 px-4 py-2 text-xs font-bold text-sky-200 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Save to Computer as .{saveAsFormat === "print" ? "pdf" : saveAsFormat}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SAVE AS CONNECTLN PDF */}
        {activeSection === "save_pdf" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Save as ConnectLn PDF</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Produce a crisp, print-ready ISO PDF with your exact page margins, headers, footers, and tables — no Adobe or Microsoft license needed.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Paper Size</p>
                  <p className="font-bold text-white mt-0.5">{pageSetup.paperSize.toUpperCase()}</p>
                </div>
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Orientation</p>
                  <p className="font-bold text-white mt-0.5 capitalize">{pageSetup.orientation}</p>
                </div>
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Est. Pages</p>
                  <p className="font-bold text-white mt-0.5">{stats.estimatedPages} page(s)</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  data-testid="backstage-export-pdf-btn"
                  onClick={onOpenPrintModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <FileCheck2 className="h-4 w-4" />
                  Create &amp; Save ConnectLn PDF
                </button>
                {onSendToSign && (
                  <button
                    type="button"
                    onClick={onSendToSign}
                    className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/40 bg-indigo-500/20 hover:bg-indigo-500/30 px-4 py-2.5 text-xs font-bold text-indigo-200 cursor-pointer"
                  >
                    <FileSignature className="h-4 w-4" />
                    Save PDF &amp; Route to ConnectLn Sign
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* HISTORY */}
        {activeSection === "history" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Version History</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Capture named checkpoints and restore earlier drafts of &ldquo;{activeDoc.title}&rdquo; anytime.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={checkpointLabel}
                onChange={(e) => setCheckpointLabel(e.target.value)}
                placeholder="Checkpoint label (e.g. Final Client Review)"
                className="flex-1 min-w-[200px] rounded-xl border border-white/15 bg-[#14171E] px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveSnapshot(checkpointLabel.trim() || undefined)
                  setCheckpointLabel("")
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5" />
                Save Checkpoint
              </button>
            </div>

            <div className="space-y-2">
              {snapshots.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-6 text-center text-xs text-zinc-400">
                  No saved checkpoints yet. Click <strong>Save Checkpoint</strong> above or press <strong>Save</strong> to capture a version.
                </div>
              ) : (
                snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="rounded-xl border border-white/10 bg-[#1B1F27] p-3.5 flex items-center justify-between gap-3 flex-wrap"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{snap.label}</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onRestoreSnapshot(snap)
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
                        title="Delete snapshot"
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
        {activeSection === "print" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Print Document</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Preview exact margins, headers, page numbers, and paper layout before sending to printer.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Paper</p>
                  <p className="font-bold text-white mt-0.5">{pageSetup.paperSize.toUpperCase()}</p>
                </div>
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Orientation</p>
                  <p className="font-bold text-white mt-0.5 capitalize">{pageSetup.orientation}</p>
                </div>
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Margins</p>
                  <p className="font-bold text-white mt-0.5 capitalize">{pageSetup.margins}</p>
                </div>
                <div className="rounded-lg bg-[#14171E] p-3">
                  <p className="text-[10px] text-zinc-400 uppercase font-bold">Columns</p>
                  <p className="font-bold text-white mt-0.5">{pageSetup.columns}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {onQuickPrint && (
                  <button
                    type="button"
                    data-testid="backstage-quick-print-btn"
                    onClick={onQuickPrint}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Quick Print (Instant)
                  </button>
                )}
                <button
                  type="button"
                  data-testid="backstage-open-print-btn"
                  onClick={onOpenPrintModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Printer className="h-4 w-4" />
                  Print Preview &amp; Setup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SHARE */}
        {activeSection === "share" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Share Document</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Collaborate across ConnectLn without sending proprietary Microsoft attachments.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {onShareToFeed && (
                <button
                  type="button"
                  onClick={onShareToFeed}
                  className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 p-4 space-y-1.5 cursor-pointer"
                >
                  <Share2 className="h-5 w-5 text-sky-400" />
                  <p className="text-xs font-bold text-white">Publish to ConnectLn Feed</p>
                  <p className="text-[11px] text-zinc-400">Share a formatted brief card to your professional network.</p>
                </button>
              )}
              {onSendToSign && (
                <button
                  type="button"
                  onClick={onSendToSign}
                  className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-indigo-400 p-4 space-y-1.5 cursor-pointer"
                >
                  <FileSignature className="h-5 w-5 text-indigo-400" />
                  <p className="text-xs font-bold text-white">Send for E-Signature</p>
                  <p className="text-[11px] text-zinc-400">Route directly to ConnectLn Sign with SHA-256 audit seal.</p>
                </button>
              )}
              <button
                type="button"
                onClick={() => onCopyShareLink(false)}
                className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-emerald-400 p-4 space-y-1.5 cursor-pointer"
              >
                <Link2 className="h-5 w-5 text-emerald-400" />
                <p className="text-xs font-bold text-white">Copy ConnectLn Docs Link</p>
                <p className="text-[11px] text-zinc-400">Share a direct workspace link to this document.</p>
              </button>
              <button
                type="button"
                onClick={onShareViaMail}
                className="text-left rounded-xl border border-white/10 bg-[#1B1F27] hover:border-amber-400 p-4 space-y-1.5 cursor-pointer"
              >
                <Mail className="h-5 w-5 text-amber-400" />
                <p className="text-xs font-bold text-white">Copy Digest for ConnectLn Mail</p>
                <p className="text-[11px] text-zinc-400">Copies a clean summary ready to paste into ConnectLn Mail.</p>
              </button>
            </div>
          </div>
        )}

        {/* SHARE AS PDF LINK */}
        {activeSection === "share_pdf_link" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">Share as ConnectLn PDF Link</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Copy a direct PDF-ready link to &ldquo;{activeDoc.title}&rdquo; or export and verify it via ConnectLn Sign.
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#1B1F27] p-5 space-y-4">
              <div className="rounded-lg bg-[#14171E] border border-white/10 px-3 py-2 text-xs font-mono text-sky-300 break-all">
                {`${typeof window !== "undefined" ? window.location.origin : "https://conectln.com"}/connectin?tab=docs&doc=${encodeURIComponent(activeDoc.id)}&view=pdf`}
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => onCopyShareLink(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B5CAD] hover:bg-[#0D6BCE] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                  Copy ConnectLn PDF Link
                </button>
                <button
                  type="button"
                  onClick={onOpenPrintModal}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <FileCheck2 className="h-4 w-4 text-rose-400" />
                  Download PDF File
                </button>
              </div>
            </div>
          </div>
        )}

        {/* EXPORT (100% Microsoft-Free) */}
        {activeSection === "export" && activeDoc && (
          <div className="space-y-5 max-w-3xl">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-xl font-extrabold text-white">Export Document</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Export in ConnectLn&apos;s own native <code className="text-sky-300">.clndoc</code> format or vendor-neutral ISO open standards — zero Microsoft <code className="text-zinc-300">.doc</code> / <code className="text-zinc-300">.docx</code>.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2.5 py-1 text-[10px] font-extrabold text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Zero Microsoft Extensions
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(
                [
                  {
                    kind: "clndoc",
                    title: "ConnectLn Native Document (.clndoc)",
                    badge: "NATIVE · RECOMMENDED",
                    desc: "ConnectLn's own self-contained format. Re-opens in ConnectLn Docs with 100% lossless formatting, tables, page setup & version history.",
                    accent: "border-sky-400/50 bg-[#17253B]/70",
                  },
                  {
                    kind: "print",
                    title: "ConnectLn PDF (.pdf)",
                    badge: "ISO 32000",
                    desc: "Universal read-only document for clients, printing, archiving, and ConnectLn Sign.",
                    accent: "border-rose-400/35 bg-[#1B1F27]",
                  },
                  {
                    kind: "odt",
                    title: "OpenDocument Text (.odt)",
                    badge: "ISO/IEC 26300",
                    desc: "Open international word-processing standard (LibreOffice, Google Docs, Apple Pages) — completely independent of Microsoft.",
                    accent: "border-emerald-400/35 bg-[#1B1F27]",
                  },
                  {
                    kind: "html",
                    title: "Standalone Web Document (.html)",
                    badge: "W3C HTML5",
                    desc: "Styled single-file HTML document that opens natively in any browser on any device.",
                    accent: "border-white/10 bg-[#1B1F27]",
                  },
                  {
                    kind: "md",
                    title: "Markdown (.md)",
                    badge: "OPEN TEXT",
                    desc: "Clean portable Markdown for documentation portals, Git repos, and publishing.",
                    accent: "border-white/10 bg-[#1B1F27]",
                  },
                  {
                    kind: "txt",
                    title: "Plain Text (.txt)",
                    badge: "UTF-8",
                    desc: "Lightweight unformatted UTF-8 text extract.",
                    accent: "border-white/10 bg-[#1B1F27]",
                  },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.kind}
                  type="button"
                  data-testid={`backstage-export-${fmt.kind}`}
                  onClick={() => onExportAs(fmt.kind)}
                  className={`text-left rounded-xl border ${fmt.accent} hover:border-sky-400 p-4 transition cursor-pointer space-y-2`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                      <FileCode2 className="h-4 w-4 text-sky-300 shrink-0" />
                      {fmt.title}
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-sky-200 shrink-0">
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
        {activeSection === "more" && activeDoc && (
          <div className="space-y-5 max-w-2xl">
            <div>
              <h2 className="text-xl font-extrabold text-white">More Document Options</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Additional document controls for &ldquo;{activeDoc.title}&rdquo;.
              </p>
            </div>
            <div className="space-y-2.5">
              {onOpenSheets && (
                <button
                  type="button"
                  data-testid="backstage-open-sheets-btn"
                  onClick={onOpenSheets}
                  className="w-full flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-950/20 hover:border-emerald-400 px-4 py-3 text-left text-xs font-bold text-emerald-200 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-emerald-400" />
                    Edit Spreadsheets (ConnectLn Forge Sheets)
                  </span>
                  <span className="text-emerald-300/80">.clnsheet →</span>
                </button>
              )}
              <button
                type="button"
                onClick={onDuplicateDoc}
                className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 px-4 py-3 text-left text-xs font-bold text-white cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Copy className="h-4 w-4 text-sky-400" />
                  Duplicate Document in ConnectLn Vault
                </span>
                <span className="text-zinc-400">Create copy</span>
              </button>
              <button
                type="button"
                onClick={onToggleReadOnly}
                className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1F27] hover:border-amber-400 px-4 py-3 text-left text-xs font-bold text-white cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  {isReadOnly ? (
                    <Unlock className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-4 w-4 text-amber-400" />
                  )}
                  {isReadOnly ? "Disable Read-Only Lock" : "Enable Read-Only Lock"}
                </span>
                <span className="text-zinc-400">{isReadOnly ? "Locked" : "Editable"}</span>
              </button>
              <button
                type="button"
                onClick={onResetPageSetup}
                className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#1B1F27] hover:border-sky-400 px-4 py-3 text-left text-xs font-bold text-white cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <RotateCcw className="h-4 w-4 text-sky-400" />
                  Reset Page Margins &amp; Layout to Default
                </span>
                <span className="text-zinc-400">Letter · Portrait</span>
              </button>
              <button
                type="button"
                onClick={onDeleteDoc}
                className="w-full flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-950/25 hover:border-rose-400 px-4 py-3 text-left text-xs font-bold text-rose-200 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-rose-400" />
                  Delete This Document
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
