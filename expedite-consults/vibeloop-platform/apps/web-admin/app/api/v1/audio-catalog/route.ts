import { NextRequest, NextResponse } from 'next/server';

const SERVER_MEDIA_CACHE = new Map<string, { data: any[]; at: number }>();
const TTL_MS = 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const kind = String(sp.get('kind') || 'song').toLowerCase();
  const rawQueries = String(sp.get('queries') || '').trim();
  const singleQ = String(sp.get('q') || 'Burna Boy Tems Afrobeats').trim().slice(0, 140);
  const seedList = rawQueries
    ? rawQueries
        .split('|')
        .map((s) => s.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 5)
    : [singleQ];

  const cacheKey = `${kind}::${seedList.join('|').toLowerCase()}`;
  const hit = SERVER_MEDIA_CACHE.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) {
    return NextResponse.json({ ok: true, count: hit.data.length, items: hit.data });
  }

  try {
    if (kind === 'book') {
      const q = seedList[0] || 'classic literature';
      const [olRes, gutRes] = await Promise.allSettled([
        fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=36`, {
          headers: { 'User-Agent': 'VibeLoopGlobal/1.0' },
          signal: AbortSignal.timeout(8500),
        }).then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve({}))),
        fetch(`https://gutendex.com/books/?search=${encodeURIComponent(q)}`, {
          headers: { 'User-Agent': 'VibeLoopGlobal/1.0' },
          signal: AbortSignal.timeout(8500),
        }).then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve({}))),
      ]);

      const mergedBooks: any[] = [];
      const seenTitles = new Set<string>();

      if (gutRes.status === 'fulfilled' && Array.isArray(gutRes.value?.results)) {
        for (const g of gutRes.value.results.slice(0, 24)) {
          const title = String(g.title || '').trim();
          const norm = title.toLowerCase().replace(/[^a-z0-9]+/g, '');
          if (!title || seenTitles.has(norm)) continue;
          seenTitles.add(norm);
          const formats = g.formats || {};
          const cover =
            formats['image/jpeg'] ||
            'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80';
          const readUrl =
            formats['text/html'] ||
            formats['text/html; charset=utf-8'] ||
            `https://www.gutenberg.org/ebooks/${g.id}`;
          const author =
            Array.isArray(g.authors) && g.authors[0]?.name
              ? String(g.authors[0].name).replace(/^([^,]+),\s*(.+)$/, '$2 $1')
              : 'Classic Author';
          const summaryText =
            Array.isArray(g.summaries) && g.summaries[0]
              ? String(g.summaries[0])
              : Array.isArray(g.subjects) && g.subjects.length > 0
                ? `Subjects: ${g.subjects.slice(0, 4).join(' · ')}. Full public-domain text available to read immediately.`
                : 'Complete full-text edition available in the VibeLoop Reading Room.';
          mergedBooks.push({
            id: `gut-${g.id}`,
            title,
            author,
            cover,
            summary: summaryText,
            readUrl,
          });
        }
      }

      if (olRes.status === 'fulfilled' && Array.isArray(olRes.value?.docs)) {
        for (let idx = 0; idx < olRes.value.docs.length && mergedBooks.length < 56; idx++) {
          const d = olRes.value.docs[idx];
          const title = String(d.title || '').trim();
          const norm = title.toLowerCase().replace(/[^a-z0-9]+/g, '');
          if (!title || seenTitles.has(norm)) continue;
          seenTitles.add(norm);
          mergedBooks.push({
            id: String(d.key || `ol-${idx}`),
            title,
            author: Array.isArray(d.author_name) ? d.author_name[0] : 'Author',
            year: d.first_publish_year ? String(d.first_publish_year) : undefined,
            cover: d.cover_i
              ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
              : 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
            summary: d.first_sentence
              ? Array.isArray(d.first_sentence)
                ? String(d.first_sentence[0])
                : String(d.first_sentence)
              : `First published ${d.first_publish_year || 'Classic Edition'} · Available in the VibeLoop & Bazaar Reading Room.`,
            readUrl: d.key ? `https://openlibrary.org${d.key}` : undefined,
          });
        }
      }

      SERVER_MEDIA_CACHE.set(cacheKey, { data: mergedBooks, at: Date.now() });
      return NextResponse.json({ ok: true, count: mergedBooks.length, items: mergedBooks });
    }

    const entity = kind === 'audiobook' ? 'audiobook' : 'song';
    const perSeedLimit = seedList.length > 1 ? 35 : 60;

    const responses = await Promise.allSettled(
      seedList.map((term) =>
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=${perSeedLimit}`,
          {
            headers: { 'User-Agent': 'Mozilla/5.0' },
            signal: AbortSignal.timeout(8000),
          }
        ).then((r): Promise<any> => (r.ok ? r.json() : Promise.resolve({})))
      )
    );

    const seenIds = new Set<string>();
    const seenTitleArtist = new Set<string>();
    const items: any[] = [];

    for (const resItem of responses) {
      if (resItem.status !== 'fulfilled') continue;
      const results = Array.isArray(resItem.value?.results) ? resItem.value.results : [];
      for (let idx = 0; idx < results.length; idx++) {
        const r = results[idx];
        if (!r?.previewUrl) continue;
        const id = String(r.trackId || r.collectionId || `${entity}-${idx}-${r.previewUrl}`);
        const title = String(r.trackName || r.collectionName || 'Untitled').trim();
        const artist = String(r.artistName || 'Artist').trim();
        const dedupeKey = `${title.toLowerCase()}::${artist.toLowerCase()}`;
        if (seenIds.has(id) || seenTitleArtist.has(dedupeKey)) continue;
        seenIds.add(id);
        seenTitleArtist.add(dedupeKey);
        items.push({
          id,
          title,
          artist,
          album: String(r.collectionName || ''),
          artwork: String(r.artworkUrl100 || '').replace('100x100bb', '400x400bb'),
          previewUrl: String(r.previewUrl),
        });
        if (items.length >= 110) break;
      }
      if (items.length >= 110) break;
    }

    SERVER_MEDIA_CACHE.set(cacheKey, { data: items, at: Date.now() });
    return NextResponse.json({ ok: true, count: items.length, items });
  } catch (err: any) {
    return NextResponse.json({ ok: false, items: [], error: err?.message || 'Catalog error' });
  }
}
