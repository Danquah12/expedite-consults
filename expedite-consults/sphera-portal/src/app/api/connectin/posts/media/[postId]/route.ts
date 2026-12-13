import { NextRequest, NextResponse } from "next/server"
import { getConnectLnMongoDb, isConnectLnMongoConfigured } from "@/lib/connectln-mongodb"

export const dynamic = "force-dynamic"

const DATA_URI_RE = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/

function extractDataUri(post: Record<string, any>, field: string): string | null {
  if (field === "thumb") {
    const t = String(post?.media?.thumbnailUrl || "")
    return DATA_URI_RE.test(t) ? t : null
  }
  if (field === "avatar") {
    const a = String(post?.author?.avatar || "")
    return DATA_URI_RE.test(a) ? a : null
  }
  const u = String(post?.media?.url || "")
  return DATA_URI_RE.test(u) ? u : null
}

/**
 * Serves legacy inline base64 `data:image/...` URIs stored on ConnectLn posts as immutable,
 * browser- and CDN-cached binary image responses so `/api/connectin/posts` JSON stays tiny (~25 KB).
 */
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ postId: string }> }
) {
  try {
    const { postId } = await ctx.params
    const cleanId = decodeURIComponent(postId || "").trim()
    if (!cleanId) return new NextResponse("Not Found", { status: 404 })

    const field = req.nextUrl.searchParams.get("field") || "media"
    let doc: Record<string, any> | null = null

    if (isConnectLnMongoConfigured()) {
      const db = await getConnectLnMongoDb()
      if (db) {
        const col = db.collection<Record<string, any>>("connectln_posts")
        const projection = { "media.url": 1, "media.thumbnailUrl": 1, "author.avatar": 1 }
        doc =
          (await col.findOne({ _id: cleanId as any }, { projection })) ||
          (await col.findOne({ id: cleanId }, { projection }))
      }
    }

    if (!doc) return new NextResponse("Not Found", { status: 404 })
    const rawUri = extractDataUri(doc, field)
    if (!rawUri) return new NextResponse("Not Found", { status: 404 })

    const match = rawUri.match(DATA_URI_RE)
    if (!match) return new NextResponse("Invalid Media", { status: 400 })

    const mime = match[1]
    const bytes = Buffer.from(match[2], "base64")
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    })
  } catch {
    return new NextResponse("Error", { status: 500 })
  }
}
