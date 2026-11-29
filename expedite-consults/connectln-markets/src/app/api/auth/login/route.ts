import { NextResponse } from "next/server";
import { encodeSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readStore, updateStore } from "@/lib/storage";
import type { SessionUser } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      name?: string;
      mode?: "login" | "register";
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = (body.password ?? "").trim();
    const mode = body.mode ?? "login";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!password || password.length < 4) {
      return NextResponse.json(
        { error: "Password must be at least 4 characters." },
        { status: 400 }
      );
    }

    const store = readStore();
    let sessionUser: SessionUser | null = null;

    if (mode === "register") {
      const existing = store.users.find(
        (u) => u.email.toLowerCase() === email
      );
      if (existing) {
        return NextResponse.json(
          { error: "An account with this email already exists." },
          { status: 409 }
        );
      }

      const displayName =
        (body.name ?? "").trim() ||
        email
          .split("@")[0]
          .replace(/[._-]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

      const parts = displayName.split(/\s+/).filter(Boolean);
      const initials =
        parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : displayName.slice(0, 2).toUpperCase();

      const newUser = {
        id: `usr-${Date.now()}`,
        name: displayName,
        email,
        password,
        initials,
        role: "Quantitative Trader",
        createdAt: new Date().toISOString(),
      };

      updateStore((draft) => {
        draft.users.push(newUser);
      });

      sessionUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        initials: newUser.initials,
        role: newUser.role,
      };
    } else {
      const found = store.users.find((u) => u.email.toLowerCase() === email);
      if (!found) {
        return NextResponse.json(
          { error: "Invalid email or password. Try admin@connectln.app." },
          { status: 401 }
        );
      }

      // Allow seeded admin demo password or exact stored password
      const isValidAdminDemo =
        found.email === "admin@connectln.app" &&
        (password === found.password ||
          password === "admin123" ||
          password === "connectln" ||
          password === "admin");

      if (!isValidAdminDemo && found.password !== password) {
        return NextResponse.json(
          { error: "Incorrect password for this account." },
          { status: 401 }
        );
      }

      sessionUser = {
        id: found.id,
        name: found.name,
        email: found.email,
        initials: found.initials,
        role: found.role,
      };
    }

    const response = NextResponse.json({
      ok: true,
      user: sessionUser,
    });

    response.cookies.set(SESSION_COOKIE_NAME, encodeSession(sessionUser), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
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
