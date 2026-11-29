import type { EmailRecipient } from "./types";

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const MAX_RECIPIENTS_PER_BATCH = 200;

/**
 * Parses comma, semicolon, or newline-separated recipients supporting:
 * - "alice@example.com"
 * - "Alice Smith <alice@example.com>"
 * - "Alice Smith, alice@example.com" (CSV row)
 */
export function parseRecipientList(
  input: string | EmailRecipient[]
): EmailRecipient[] {
  const result: EmailRecipient[] = [];
  const seen = new Set<string>();

  const add = (emailRaw: string, nameRaw?: string) => {
    const email = emailRaw.trim().toLowerCase().replace(/^["']|["']$/g, "");
    if (!EMAIL_REGEX.test(email) || seen.has(email)) return;
    seen.add(email);
    const cleanName = nameRaw?.trim().replace(/^["']|["']$/g, "");
    result.push({
      email,
      ...(cleanName && !cleanName.includes("@") ? { name: cleanName } : {}),
    });
  };

  if (Array.isArray(input)) {
    for (const item of input) {
      if (result.length >= MAX_RECIPIENTS_PER_BATCH) break;
      if (item && typeof item.email === "string") {
        add(item.email, item.name);
      }
    }
    return result;
  }

  const lines = String(input || "")
    .replace(/\r\n/g, "\n")
    .split(/[\n;]+/);

  for (const rawLine of lines) {
    if (result.length >= MAX_RECIPIENTS_PER_BATCH) break;
    const line = rawLine.trim();
    if (!line) continue;

    // Check CSV format: "Name, email@domain.com" on one line
    const commaParts = line.split(",").map((p) => p.trim()).filter(Boolean);
    if (
      commaParts.length === 2 &&
      !commaParts[0].includes("@") &&
      EMAIL_REGEX.test(commaParts[1].replace(/^.*<([^>]+)>$/, "$1").trim())
    ) {
      const name = commaParts[0];
      const bracketMatch = commaParts[1].match(/<([^>]+)>/);
      add(bracketMatch ? bracketMatch[1] : commaParts[1], name);
      continue;
    }

    for (const token of commaParts) {
      if (result.length >= MAX_RECIPIENTS_PER_BATCH) break;
      const angleMatch = token.match(/^(.*?)<([^<>]+)>$/);
      if (angleMatch) {
        add(angleMatch[2], angleMatch[1]);
      } else {
        add(token);
      }
    }
  }

  return result;
}
