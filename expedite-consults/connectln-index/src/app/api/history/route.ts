import { NextRequest, NextResponse } from "next/server";
import {
  addSearchHistory,
  clearSearchHistory,
  getRecentSearches,
} from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const history = await getRecentSearches();
  return NextResponse.json({ history });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { query?: unknown };
    const query = typeof body.query === "string" ? body.query : "";
    const history = await addSearchHistory(query);
    return NextResponse.json({ history });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const singleQuery = searchParams.get("query") ?? undefined;
  const history = await clearSearchHistory(singleQuery);
  return NextResponse.json({ history });
}
