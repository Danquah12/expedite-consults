import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "connectln_leads_session";

export interface SessionPayload {
  email: string;
  name: string;
  role: string;
  loggedInAt: string;
}

export function encodeSession(payload: SessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeSession(raw: string | undefined | null): SessionPayload | null {
  if (!raw) return null;
  try {
    const json = Buffer.from(raw, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as Partial<SessionPayload>;
    if (!parsed.email) return null;
    return {
      email: parsed.email,
      name: parsed.name || "Admin ConnectLn",
      role: parsed.role || "Super Admin",
      loggedInAt: parsed.loggedInAt || new Date().toISOString(),
    };
  } catch {
    // Support plain email string fallback if ever set directly
    if (raw.includes("@")) {
      return {
        email: raw,
        name: "Admin ConnectLn",
        role: "Super Admin",
        loggedInAt: new Date().toISOString(),
      };
    }
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return decodeSession(token);
}
