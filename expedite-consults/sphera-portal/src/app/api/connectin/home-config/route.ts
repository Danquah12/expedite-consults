import { NextRequest, NextResponse } from "next/server"
import { getConnectLnMongoDb } from "@/lib/connectln-mongodb"
import { isSuperAdminUser } from "@/lib/connectin-profile"
import {
  DEFAULT_HOME_DISPLAY_CONFIG,
  normalizeHomeDisplayConfig,
  type HomeDisplayConfig,
} from "@/lib/connectln-home-display-config"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const COLLECTION_NAME = "connectln_home_display_config"
const CONFIG_DOC_ID = "global_home_display_config_v1"

interface GlobalHomeConfigCache {
  __connectlnHomeDisplayConfig?: HomeDisplayConfig
  __connectlnHomeDisplayConfigTs?: number
  __connectlnHomeDisplayMongoConnected?: boolean
}

const g = globalThis as unknown as GlobalHomeConfigCache
const HOME_CONFIG_TTL_MS = 60 * 1000

async function readGlobalHomeConfig(): Promise<{
  config: HomeDisplayConfig
  mongoConnected: boolean
  source: "mongodb" | "memory" | "default"
}> {
  const now = Date.now()
  if (
    g.__connectlnHomeDisplayConfig &&
    g.__connectlnHomeDisplayConfigTs &&
    now - g.__connectlnHomeDisplayConfigTs < HOME_CONFIG_TTL_MS
  ) {
    return {
      config: g.__connectlnHomeDisplayConfig,
      mongoConnected: Boolean(g.__connectlnHomeDisplayMongoConnected),
      source: "memory",
    }
  }
  try {
    const db = await getConnectLnMongoDb()
    if (db) {
      const doc = await db.collection(COLLECTION_NAME).findOne({ _id: CONFIG_DOC_ID as any })
      if (doc) {
        const normalized = normalizeHomeDisplayConfig(doc)
        g.__connectlnHomeDisplayConfig = normalized
        g.__connectlnHomeDisplayConfigTs = now
        g.__connectlnHomeDisplayMongoConnected = true
        return { config: normalized, mongoConnected: true, source: "mongodb" }
      }
      g.__connectlnHomeDisplayConfigTs = now
      g.__connectlnHomeDisplayMongoConnected = true
      return {
        config: g.__connectlnHomeDisplayConfig || DEFAULT_HOME_DISPLAY_CONFIG,
        mongoConnected: true,
        source: g.__connectlnHomeDisplayConfig ? "memory" : "default",
      }
    }
  } catch (err) {
    console.error("[ConnectLn Home Config GET] MongoDB error:", err)
  }

  return {
    config: g.__connectlnHomeDisplayConfig || DEFAULT_HOME_DISPLAY_CONFIG,
    mongoConnected: false,
    source: g.__connectlnHomeDisplayConfig ? "memory" : "default",
  }
}

export async function GET() {
  const result = await readGlobalHomeConfig()
  return NextResponse.json(
    {
      ok: true,
      config: result.config,
      mongoConnected: result.mongoConnected,
      source: result.source,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
      },
    }
  )
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const actor = body?.actor || {
      email: body?.adminEmail,
      name: body?.adminName,
      role: body?.adminRole,
    }

    if (!isSuperAdminUser(actor)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Forbidden: Only authorized ConnectLn administrators can update Home Page display settings.",
        },
        { status: 403 }
      )
    }

    const incomingConfig = body?.config ?? body
    const normalized = normalizeHomeDisplayConfig({
      ...incomingConfig,
      updatedBy: String(actor?.name || actor?.email || "ConnectLn Admin").trim(),
      updatedAtIso: new Date().toISOString(),
    })

    g.__connectlnHomeDisplayConfig = normalized
    g.__connectlnHomeDisplayConfigTs = Date.now()

    let mongoConnected = false
    try {
      const db = await getConnectLnMongoDb()
      if (db) {
        mongoConnected = true
        await db.collection(COLLECTION_NAME).updateOne(
          { _id: CONFIG_DOC_ID as any },
          {
            $set: {
              ...normalized,
              updatedAtMs: Date.now(),
            },
          },
          { upsert: true }
        )
      }
    } catch (err) {
      console.error("[ConnectLn Home Config POST] MongoDB save error:", err)
    }

    return NextResponse.json({
      ok: true,
      config: normalized,
      mongoConnected,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to save Home Page display configuration" },
      { status: 500 }
    )
  }
}
