import { NextRequest, NextResponse } from 'next/server';

const SERVER_MEDIA_CACHE = new Map<string, { data: any; at: number }>();
const TTL_MS = 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const kind = String(sp.get('kind') || 'song').toLowerCase();
  const q = String(sp.get('q') || 'Burna Boy Tems Afrobeats').trim().slice(0, 120);
  const cacheKey = `${kind}::${q.toLowerCase()}`;

  const hit = SERVER_MEDIA_CACHE.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ ok: true, items: hit.data });
  }

  try {
    if (kind === 'book') {
      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=18`,
        {
          headers: { 'User-Agent': 'VibeLoopGlobal/1.0' },
          signal: AbortSignal.timeout(8000),
        }
      );
      const data = await res.json().catch(() => ({}));
      const docs = Array.isArray(data?.docs) ? data.docs : [];
      const items = docs.slice(0, 18).map((d: any, idx: number) => ({
        id: String(d.key || `ol-${idx}`),
        title: String(d.title || 'Book Edition'),
        author: Array.isArray(d.author_name) ? d.author_name[0] : 'Author',
        cover: d.cover_i
          ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
          : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
        summary: d.first_sentence
          ? Array.isArray(d.first_sentence)
            ? String(d.first_sentence[0])
            : String(d.first_sentence)
          : `Published ${d.first_publish_year || ''} · Available in VibeLoop & Bazaar Reading Room.`,
        readUrl: d.key ? `https://openlibrary.org${d.key}` : undefined,
      }));
      SERVER_MEDIA_CACHE.set(cacheKey, { data: items, at: Date.now() });
      return NextResponse.json({ ok: true, items });
    }

    const entity = kind === 'audiobook' ? 'audiobook' : 'song';
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=${entity}&limit=24`,
      {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000),
      }
    );
    const data = await res.json().catch(() => ({}));
    const items = (Array.isArray(data?.results) ? data.results : [])
      .filter((r: any) => Boolean(r.previewUrl))
      .map((r: any, idx: number) => ({
        id: String(r.trackId || r.collectionId || `${entity}-${idx}`),
        title: String(r.trackName || r.collectionName || 'Untitled'),
        artist: String(r.artistName || 'Artist'),
        album: String(r.collectionName || ''),
        artwork: String(r.artworkUrl100 || '').replace('100x100bb', '300x300bb'),
        previewUrl: String(r.previewUrl),
      }));
    SERVER_MEDIA_CACHE.set(cacheKey, { data: items, at: Date.now() });
    return NextResponse.json({ ok: true, items });
  } catch (err: any) {
    return NextResponse.json({ ok: false, items: [], error: err?.message || 'Catalog error' });
  }
}
