"use client"

/**
 * ConnectLn Native OS File Handler & Desktop App Integration
 *
 * Enables double-clicking `.clndoc` (and `.odt`) files directly from Windows File Explorer,
 * macOS Finder, or ChromeOS Files to open straight inside ConnectLn Forge Docs — just like
 * Word opens `.docx`, Excel opens `.xlsx`, and PowerPoint opens `.pptx` — plus native
 * File System Access API direct disk Save (`Ctrl+S`) and Save As dialogs.
 */

export interface LaunchedLocalFile {
  file: File
  handle: any | null
  source: "os_launch" | "file_picker"
  receivedAt: number
}

export const CONNECTLN_OS_FILE_OPENED_EVENT = "connectln_os_file_opened"
export const CONNECTLN_OS_SHEET_OPENED_EVENT = "connectln_os_sheet_opened"
export const CONNECTLN_OS_SLIDE_OPENED_EVENT = "connectln_os_slide_opened"
export const CONNECTLN_INSTALL_STATE_CHANGED_EVENT = "connectln_install_state_changed"

let initialized = false
let pendingLaunchedFiles: LaunchedLocalFile[] = []
let pendingLaunchedSheetFiles: LaunchedLocalFile[] = []
let pendingLaunchedSlideFiles: LaunchedLocalFile[] = []
let deferredInstallPrompt: any = null

export function isStandaloneDesktopApp(): boolean {
  if (typeof window === "undefined") return false
  try {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches ||
      (window.navigator as any).standalone === true
    )
  } catch {
    return false
  }
}

export function canTriggerInstallPrompt(): boolean {
  return Boolean(deferredInstallPrompt)
}

export async function promptInstallConnectLnApp(): Promise<"accepted" | "dismissed" | "manual"> {
  if (!deferredInstallPrompt) {
    return "manual"
  }
  try {
    await deferredInstallPrompt.prompt()
    const choice = await deferredInstallPrompt.userChoice
    const outcome = choice?.outcome === "accepted" ? "accepted" : "dismissed"
    if (outcome === "accepted") {
      deferredInstallPrompt = null
      window.dispatchEvent(new Event(CONNECTLN_INSTALL_STATE_CHANGED_EVENT))
    }
    return outcome
  } catch {
    return "manual"
  }
}

export function consumePendingLaunchedFiles(): LaunchedLocalFile[] {
  const items = [...pendingLaunchedFiles]
  pendingLaunchedFiles = []
  return items
}

export function consumePendingLaunchedSheetFiles(): LaunchedLocalFile[] {
  const items = [...pendingLaunchedSheetFiles]
  pendingLaunchedSheetFiles = []
  return items
}

export function consumePendingLaunchedSlideFiles(): LaunchedLocalFile[] {
  const items = [...pendingLaunchedSlideFiles]
  pendingLaunchedSlideFiles = []
  return items
}

export function initConnectLnFileHandler(): void {
  if (typeof window === "undefined" || initialized) return
  initialized = true

  // 1. Register service worker so Chrome/Edge enables Desktop App install + OS File Handling
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {})
  }

  // 2. Capture native Desktop App install prompt (`beforeinstallprompt`)
  window.addEventListener("beforeinstallprompt", (e: Event) => {
    e.preventDefault()
    deferredInstallPrompt = e
    window.dispatchEvent(new Event(CONNECTLN_INSTALL_STATE_CHANGED_EVENT))
  })

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null
    window.dispatchEvent(new Event(CONNECTLN_INSTALL_STATE_CHANGED_EVENT))
  })

  // 3. W3C File Handling API (`window.launchQueue`): triggered when a user double-clicks a `.clndoc` file in Windows / macOS / ChromeOS
  const winAny = window as any
  if (winAny.launchQueue && typeof winAny.launchQueue.setConsumer === "function") {
    winAny.launchQueue.setConsumer(async (launchParams: { files?: any[] }) => {
      const handles = Array.isArray(launchParams?.files) ? launchParams.files : []
      if (handles.length === 0) return

      let sawDoc = false
      let sawSheet = false
      let sawSlide = false
      for (const handle of handles) {
        try {
          if (typeof handle?.getFile === "function") {
            const file: File = await handle.getFile()
            const ext = (file.name.split(".").pop() || "").toLowerCase()
            const entry: LaunchedLocalFile = {
              file,
              handle,
              source: "os_launch",
              receivedAt: Date.now(),
            }
            if (ext === "clnsheet" || ext === "ods" || ext === "csv") {
              pendingLaunchedSheetFiles.push(entry)
              sawSheet = true
            } else if (ext === "clnslide" || ext === "odp") {
              pendingLaunchedSlideFiles.push(entry)
              sawSlide = true
            } else {
              pendingLaunchedFiles.push(entry)
              sawDoc = true
            }
          }
        } catch {
          // ignore unreadable handle
        }
      }

      if (sawSheet) {
        window.dispatchEvent(new CustomEvent(CONNECTLN_OS_SHEET_OPENED_EVENT))
      }
      if (sawSlide) {
        window.dispatchEvent(new CustomEvent(CONNECTLN_OS_SLIDE_OPENED_EVENT))
      }
      if (sawDoc) {
        window.dispatchEvent(new CustomEvent(CONNECTLN_OS_FILE_OPENED_EVENT))
      }
    })
  }
}

export async function writeContentToDiskHandle(
  handle: any,
  data: string | Uint8Array
): Promise<boolean> {
  if (!handle || typeof handle.createWritable !== "function") return false
  try {
    if (typeof handle.queryPermission === "function") {
      const perm = await handle.queryPermission({ mode: "readwrite" })
      if (perm !== "granted" && typeof handle.requestPermission === "function") {
        const req = await handle.requestPermission({ mode: "readwrite" })
        if (req !== "granted") return false
      }
    }
    const writable = await handle.createWritable()
    if (data instanceof Uint8Array) {
      const ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
      await writable.write(new Blob([ab as ArrayBuffer]))
    } else {
      await writable.write(data)
    }
    await writable.close()
    return true
  } catch {
    return false
  }
}

export async function openLocalDocumentWithPicker(): Promise<LaunchedLocalFile | null | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showOpenFilePicker
  if (typeof picker !== "function") return "unsupported"

  try {
    const [handle] = await picker({
      multiple: false,
      types: [
        {
          description: "ConnectLn Native Document (.clndoc)",
          accept: {
            "application/vnd.connectln.doc+json": [".clndoc"],
            "application/json": [".clndoc"],
          },
        },
        {
          description: "Open Standards (.odt, .html, .md, .txt)",
          accept: {
            "application/vnd.oasis.opendocument.text": [".odt"],
            "text/html": [".html", ".htm"],
            "text/markdown": [".md"],
            "text/plain": [".txt"],
          },
        },
      ],
    })
    if (!handle) return null
    const file: File = await handle.getFile()
    return {
      file,
      handle,
      source: "file_picker",
      receivedAt: Date.now(),
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return null
    return "unsupported"
  }
}

export async function saveAsToLocalDiskWithPicker(opts: {
  suggestedName: string
  ext: "clndoc" | "odt" | "html" | "md" | "txt"
  data: string | Uint8Array
}): Promise<{ saved: boolean; handle: any | null; fileName: string } | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showSaveFilePicker
  if (typeof picker !== "function") return "unsupported"

  const typeMap: Record<
    "clndoc" | "odt" | "html" | "md" | "txt",
    { description: string; accept: Record<string, string[]> }
  > = {
    clndoc: {
      description: "ConnectLn Native Document (.clndoc)",
      accept: { "application/vnd.connectln.doc+json": [".clndoc"] },
    },
    odt: {
      description: "OpenDocument Text (.odt)",
      accept: { "application/vnd.oasis.opendocument.text": [".odt"] },
    },
    html: {
      description: "Standalone Web Document (.html)",
      accept: { "text/html": [".html"] },
    },
    md: {
      description: "Markdown (.md)",
      accept: { "text/markdown": [".md"] },
    },
    txt: {
      description: "Plain Text (.txt)",
      accept: { "text/plain": [".txt"] },
    },
  }

  try {
    const handle = await picker({
      suggestedName: `${opts.suggestedName}.${opts.ext}`,
      types: [typeMap[opts.ext]],
    })
    if (!handle) return { saved: false, handle: null, fileName: "" }
    const ok = await writeContentToDiskHandle(handle, opts.data)
    return {
      saved: ok,
      handle: ok ? handle : null,
      fileName: handle.name || `${opts.suggestedName}.${opts.ext}`,
    }
  } catch (err: any) {
    if (err?.name === "AbortError") {
      return { saved: false, handle: null, fileName: "" }
    }
    return "unsupported"
  }
}

export async function openLocalSheetWithPicker(): Promise<LaunchedLocalFile | null | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showOpenFilePicker
  if (typeof picker !== "function") return "unsupported"
  try {
    const [handle] = await picker({
      multiple: false,
      types: [
        {
          description: "ConnectLn Native Workbook (.clnsheet)",
          accept: {
            "application/vnd.connectln.sheet+json": [".clnsheet"],
            "application/json": [".clnsheet", ".json"],
          },
        },
        {
          description: "Open Spreadsheets (.csv, .ods)",
          accept: {
            "text/csv": [".csv"],
            "application/vnd.oasis.opendocument.spreadsheet": [".ods"],
          },
        },
      ],
    })
    if (!handle) return null
    const file: File = await handle.getFile()
    return { file, handle, source: "file_picker", receivedAt: Date.now() }
  } catch (err: any) {
    if (err?.name === "AbortError") return null
    return "unsupported"
  }
}

export async function saveAsSheetToLocalDiskWithPicker(opts: {
  suggestedName: string
  ext: "clnsheet" | "ods" | "csv" | "json"
  data: string | Uint8Array
}): Promise<{ saved: boolean; handle: any | null; fileName: string } | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showSaveFilePicker
  if (typeof picker !== "function") return "unsupported"

  const typeMap: Record<
    "clnsheet" | "ods" | "csv" | "json",
    { description: string; accept: Record<string, string[]> }
  > = {
    clnsheet: {
      description: "ConnectLn Native Workbook (.clnsheet)",
      accept: { "application/vnd.connectln.sheet+json": [".clnsheet"] },
    },
    ods: {
      description: "OpenDocument Spreadsheet (.ods)",
      accept: { "application/vnd.oasis.opendocument.spreadsheet": [".ods"] },
    },
    csv: {
      description: "Comma-Separated Values (.csv)",
      accept: { "text/csv": [".csv"] },
    },
    json: {
      description: "Workbook Data (.json)",
      accept: { "application/json": [".json"] },
    },
  }

  try {
    const handle = await picker({
      suggestedName: `${opts.suggestedName}.${opts.ext}`,
      types: [typeMap[opts.ext]],
    })
    if (!handle) return { saved: false, handle: null, fileName: "" }
    const ok = await writeContentToDiskHandle(handle, opts.data)
    return {
      saved: ok,
      handle: ok ? handle : null,
      fileName: handle.name || `${opts.suggestedName}.${opts.ext}`,
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return { saved: false, handle: null, fileName: "" }
    return "unsupported"
  }
}

export async function openLocalSlideWithPicker(): Promise<LaunchedLocalFile | null | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showOpenFilePicker
  if (typeof picker !== "function") return "unsupported"
  try {
    const [handle] = await picker({
      multiple: false,
      types: [
        {
          description: "ConnectLn Native Presentation (.clnslide)",
          accept: {
            "application/vnd.connectln.slide+json": [".clnslide"],
            "application/json": [".clnslide", ".json"],
          },
        },
      ],
    })
    if (!handle) return null
    const file: File = await handle.getFile()
    return { file, handle, source: "file_picker", receivedAt: Date.now() }
  } catch (err: any) {
    if (err?.name === "AbortError") return null
    return "unsupported"
  }
}

export async function saveAsSlideToLocalDiskWithPicker(opts: {
  suggestedName: string
  ext: "clnslide" | "odp" | "html" | "json"
  data: string | Uint8Array
}): Promise<{ saved: boolean; handle: any | null; fileName: string } | "unsupported"> {
  if (typeof window === "undefined") return "unsupported"
  const picker = (window as any).showSaveFilePicker
  if (typeof picker !== "function") return "unsupported"

  const typeMap: Record<
    "clnslide" | "odp" | "html" | "json",
    { description: string; accept: Record<string, string[]> }
  > = {
    clnslide: {
      description: "ConnectLn Native Presentation (.clnslide)",
      accept: { "application/vnd.connectln.slide+json": [".clnslide"] },
    },
    odp: {
      description: "OpenDocument Presentation (.odp)",
      accept: { "application/vnd.oasis.opendocument.presentation": [".odp"] },
    },
    html: {
      description: "Interactive Web Deck (.html)",
      accept: { "text/html": [".html"] },
    },
    json: {
      description: "Presentation Data (.json)",
      accept: { "application/json": [".json"] },
    },
  }

  try {
    const handle = await picker({
      suggestedName: `${opts.suggestedName}.${opts.ext}`,
      types: [typeMap[opts.ext]],
    })
    if (!handle) return { saved: false, handle: null, fileName: "" }
    const ok = await writeContentToDiskHandle(handle, opts.data)
    return {
      saved: ok,
      handle: ok ? handle : null,
      fileName: handle.name || `${opts.suggestedName}.${opts.ext}`,
    }
  } catch (err: any) {
    if (err?.name === "AbortError") return { saved: false, handle: null, fileName: "" }
    return "unsupported"
  }
}
