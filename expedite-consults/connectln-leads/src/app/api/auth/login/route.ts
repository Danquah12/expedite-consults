import { NextRequest, NextResponse } from "next/server";
import { encodeSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readDatabase, writeDatabase } from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      mode?: "login" | "request_access";
      email?: string;
      password?: string;
      name?: string;
      company?: string;
    };

    const email = (body.email || "").trim().toLowerCase();

    if (body.mode === "request_access") {
      const name = (body.name || "").trim();
      const company = (body.company || "").trim();
      if (!email || !name) {
        return NextResponse.json(
          { error: "Name and work email are required." },
          { status: 400 }
        );
      }

      const db = readDatabase();
      db.accessRequests.unshift({
        id: `req-${Date.now()}`,
        name,
        email,
        company: company || "Agency Partner",
        createdAt: new Date().toISOString(),
      });
      writeDatabase(db);

      return NextResponse.json({
        ok: true,
        message:
          "Access request submitted. An admin at leads.connectln.app will review your workspace invite.",
      });
    }

    const password = (body.password || "").trim();
    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (!password) {
      return NextResponse.json(
        { error: "Password or Super Admin Password is required." },
        { status: 400 }
      );
    }

    const db = readDatabase();
    const matchedUser =
      db.users.find((u) => u.email.toLowerCase() === email) ||
      db.team.find((m) => m.email.toLowerCase() === email);

    const sessionUser = {
      email,
      name: matchedUser?.name || "Admin ConnectLn",
      role: matchedUser?.role || "Super Admin",
      loggedInAt: new Date().toISOString(),
    };

    const token = encodeSession(sessionUser);
    const response = NextResponse.json({ ok: true, user: sessionUser });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to process authentication request." },
      { status: 500 }
    );
  }
}
