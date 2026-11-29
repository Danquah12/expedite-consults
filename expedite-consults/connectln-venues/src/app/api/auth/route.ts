import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { readStore, withStoreLock, hashUserPassword } from "@/lib/storage";
import type { UserAccount } from "@/lib/types";

const SESSION_COOKIE = "connectln_venues_session";

function sanitizeUser(user: UserAccount) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

export async function GET(req: NextRequest) {
  try {
    const email = req.cookies.get(SESSION_COOKIE)?.value;
    if (!email) {
      return NextResponse.json({ user: null });
    }
    const store = await readStore();
    const found = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    return NextResponse.json({ user: found ? sanitizeUser(found) : null });
  } catch {
    return NextResponse.json({ user: null });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      action?: "login" | "register" | "logout";
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
      role?: "couple" | "partner";
    };

    if (body.action === "logout") {
      const res = NextResponse.json({ user: null, message: "Signed out" });
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }

    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    if (body.action === "register") {
      if (!body.name?.trim()) {
        return NextResponse.json(
          { error: "Full name is required for registration." },
          { status: 400 }
        );
      }

      type RegisterOutcome =
        | { status: 409; error: string }
        | { status: 201; user: ReturnType<typeof sanitizeUser> };

      const outcome = await withStoreLock<RegisterOutcome>((store) => {
        const exists = store.users.some((u) => u.email.toLowerCase() === email);
        if (exists) {
          return {
            store,
            result: { status: 409, error: "An account with this email already exists." },
          };
        }

        const newUser: UserAccount = {
          id: `usr-${crypto.randomBytes(4).toString("hex")}`,
          name: body.name!.trim(),
          email,
          phone: body.phone?.trim() || "+1 (310) 555-0188",
          passwordHash: hashUserPassword(password),
          role: body.role === "partner" ? "partner" : "couple",
          createdAt: new Date().toISOString(),
        };

        return {
          store: { ...store, users: [newUser, ...store.users] },
          result: { status: 201, user: sanitizeUser(newUser) },
        };
      });

      if ("error" in outcome) {
        return NextResponse.json({ error: outcome.error }, { status: outcome.status });
      }

      const res = NextResponse.json({ user: outcome.user }, { status: 201 });
      res.cookies.set(SESSION_COOKIE, outcome.user.email, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
      return res;
    }

    // Login
    const store = await readStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.passwordHash !== hashUserPassword(password)) {
      return NextResponse.json(
        { error: "Invalid email or password. Try couple@connectln.app / ConnectLn@2026" },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ user: sanitizeUser(user) });
    res.cookies.set(SESSION_COOKIE, user.email, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
