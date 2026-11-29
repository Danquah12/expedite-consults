/**
 * Sprint 4 — Hashtag Parsing, Discovery Filtering & Threaded Comment Tree Helpers (DISC-01, SOC-02)
 */

export function extractHashtags(caption = '') {
  const matches = String(caption).match(/#[a-zA-Z0-9_]{1,50}/g) || [];
  const seen = new Set();
  const out = [];
  for (const raw of matches) {
    const clean = raw.slice(1).toLowerCase();
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

/**
 * Organizes flat comments into top-level comments with nested `replies[]` (SOC-02).
 */
export function buildCommentThreads(flatComments = []) {
  const byId = new Map();
  const roots = [];

  for (const c of flatComments) {
    byId.set(c.id, { ...c, replies: [] });
  }

  for (const c of flatComments) {
    const node = byId.get(c.id);
    if (c.parentId && byId.has(c.parentId)) {
      byId.get(c.parentId).replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}
