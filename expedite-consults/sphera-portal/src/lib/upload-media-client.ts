export interface UploadedMediaResult {
  videoUrl: string
  mimeType: string
  sizeBytes: number
}

/**
 * Reads an uploaded media file cleanly into a Data URL (for <= 2 MB) or Blob URL
 * so ConnectLn Business / Bazaar Business drafts can preview and publish immediately.
 */
export async function uploadMediaFile(file: File): Promise<UploadedMediaResult> {
  const mimeType = file.type || "image/jpeg"
  const sizeBytes = file.size || 0
  if (sizeBytes <= 2 * 1024 * 1024 && typeof FileReader !== "undefined") {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result || ""))
      reader.onerror = () => reject(new Error("File read failed"))
      reader.readAsDataURL(file)
    })
    if (dataUrl) {
      return { videoUrl: dataUrl, mimeType, sizeBytes }
    }
  }
  const objectUrl = URL.createObjectURL(file)
  return { videoUrl: objectUrl, mimeType, sizeBytes }
}
