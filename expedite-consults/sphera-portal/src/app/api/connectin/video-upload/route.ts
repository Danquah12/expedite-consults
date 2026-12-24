import { NextRequest, NextResponse } from "next/server"
import { Binary } from "mongodb"
import { getConnectLnMongoDb, isConnectLnMongoConfigured } from "@/lib/connectln-mongodb"

export const dynamic = "force-dynamic"
export const revalidate = 0

const CHUNKS_COL = "connectln_video_chunks"
const META_COL = "connectln_videos"

const globalForVideo = globalThis as unknown as {
  __connectlnMemVideos?: Map<string, { contentType: string; buffer: Buffer }>
  __connectlnMemChunks?: Map<string, Buffer[]>
}
if (!globalForVideo.__connectlnMemVideos) globalForVideo.__connectlnMemVideos = new Map()
if (!globalForVideo.__connectlnMemChunks) globalForVideo.__connectlnMemChunks = new Map()

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const chunk = form.get("chunk") as File | null
    const uploadId = String(form.get("uploadId") || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80)
    const chunkIndex = Math.max(0, Number(form.get("chunkIndex") || 0))
    const totalChunks = Math.max(1, Number(form.get("totalChunks") || 1))
    const contentType = String(form.get("contentType") || chunk?.type || "video/mp4")

    if (!chunk || !uploadId || totalChunks > 30) {
      return NextResponse.json({ success: false, error: "Invalid video upload chunk" }, { status: 400 })
    }

    const buf = Buffer.from(await chunk.arrayBuffer())
    if (buf.byteLength === 0 || buf.byteLength > 4_000_000) {
      return NextResponse.json({ success: false, error: "Chunk size out of bounds" }, { status: 400 })
    }

    if (isConnectLnMongoConfigured()) {
      const db = await getConnectLnMongoDb()
      if (db) {
        await db.collection<Record<string, any>>(CHUNKS_COL).updateOne(
          { _id: `${uploadId}_${chunkIndex}` as any },
          {
            $set: {
              _id: `${uploadId}_${chunkIndex}`,
              uploadId,
              chunkIndex,
              totalChunks,
              size: buf.byteLength,
              data: new Binary(buf),
              createdAt: new Date().toISOString(),
            },
          },
          { upsert: true }
        )

        if (chunkIndex === totalChunks - 1) {
          const chunkDocs = await db
            .collection<Record<string, any>>(CHUNKS_COL)
            .find({ uploadId }, { projection: { chunkIndex: 1, size: 1 } })
            .sort({ chunkIndex: 1 })
            .toArray()
          const chunkSizes = chunkDocs.map((d) => Number(d.size || 0))
          const totalBytes = chunkSizes.reduce((a, b) => a + b, 0)
          await db.collection<Record<string, any>>(META_COL).updateOne(
            { _id: uploadId as any },
            {
              $set: {
                _id: uploadId,
                contentType,
                totalChunks,
                chunkSizes,
                totalBytes,
                createdAt: new Date().toISOString(),
              },
            },
            { upsert: true }
          )
        }

        return NextResponse.json({
          success: true,
          uploadId,
          complete: chunkIndex === totalChunks - 1,
          url: `/api/connectin/video-upload?id=${encodeURIComponent(uploadId)}`,
        })
      }
    }

    // In-memory fallback
    const arr = globalForVideo.__connectlnMemChunks?.get(uploadId) || []
    arr[chunkIndex] = buf
    globalForVideo.__connectlnMemChunks?.set(uploadId, arr)
    if (chunkIndex === totalChunks - 1) {
      globalForVideo.__connectlnMemVideos?.set(uploadId, {
        contentType,
        buffer: Buffer.concat(arr.filter(Boolean)),
      })
      globalForVideo.__connectlnMemChunks?.delete(uploadId)
    }

    return NextResponse.json({
      success: true,
      uploadId,
      complete: chunkIndex === totalChunks - 1,
      url: `/api/connectin/video-upload?id=${encodeURIComponent(uploadId)}`,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Video upload failed" },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const uploadId = String(searchParams.get("id") || "").replace(/[^a-zA-Z0-9_-]/g, "")
  if (!uploadId) {
    return new NextResponse("Missing id", { status: 400 })
  }

  let contentType = "video/mp4"
  let fullBuf: Buffer | null = null

  if (isConnectLnMongoConfigured()) {
    try {
      const db = await getConnectLnMongoDb()
      if (db) {
        const meta = await db.collection<Record<string, any>>(META_COL).findOne({ _id: uploadId as any })
        if (meta) {
          contentType = String(meta.contentType || "video/mp4")
          const chunks = await db
            .collection<Record<string, any>>(CHUNKS_COL)
            .find({ uploadId })
            .sort({ chunkIndex: 1 })
            .toArray()
          const parts = chunks.map((c) => {
            const raw = c.data
            if (Buffer.isBuffer(raw)) return raw
            if (raw?.buffer) return Buffer.from(raw.buffer)
            return Buffer.alloc(0)
          })
          fullBuf = Buffer.concat(parts)
        }
      }
    } catch {}
  }

  if (!fullBuf) {
    const mem = globalForVideo.__connectlnMemVideos?.get(uploadId)
    if (mem) {
      contentType = mem.contentType
      fullBuf = mem.buffer
    }
  }

  if (!fullBuf || fullBuf.byteLength === 0) {
    return new NextResponse("Video not found", { status: 404 })
  }

  const total = fullBuf.byteLength
  const range = req.headers.get("range")
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range)
    if (match) {
      const start = match[1] ? Number(match[1]) : 0
      const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1
      if (start <= end && start < total) {
        const slice = fullBuf.subarray(start, end + 1)
        return new NextResponse(new Uint8Array(slice), {
          status: 206,
          headers: {
            "Content-Type": contentType,
            "Content-Range": `bytes ${start}-${end}/${total}`,
            "Accept-Ranges": "bytes",
            "Content-Length": String(slice.byteLength),
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        })
      }
    }
  }

  return new NextResponse(new Uint8Array(fullBuf), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(total),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  })
}
