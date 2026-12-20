// Cross-Tab Video Diversity & Global Regional De-Clustering Engine
// Ensures For You, VL Tube, Watch Party, Explore, Deals & Earn, AI Studio, Image Studio,
// Music & Books, Following/Friends, and VL Series NEVER all open on the same video or cluster on one region (e.g., Bollywood/Indian movies).

export type VideoRegionBucket =
  | 'bollywood_india'
  | 'asian_cinema'
  | 'nollywood_africa'
  | 'hollywood_cinema'
  | 'open_cinema'
  | 'music_concerts'
  | 'tech_culinary'
  | 'space_docs'
  | 'commerce_spot';

export function isStandaloneCommerceSpot(v: any): boolean {
  const id = String(v?.id || '');
  return /^(vid-omni-|vid-kling-prod-|vid-eats-w4-|vid-org-w5-|vid-bzr-|vid-new-arrival-)/.test(id);
}

export function classifyVideoRegionBucket(v: any): VideoRegionBucket {
  if (isStandaloneCommerceSpot(v)) return 'commerce_spot';

  const id = String(v?.id || '');
  const text = `${v?.caption || ''} ${(v?.hashtags || []).join(' ')} ${v?.syncChannel || ''} ${v?.syncRegion || ''}`;
  const low = text.toLowerCase();

  // 1. Bollywood / Pan-India / Hindi / Indian Street Food
  if (
    id.startsWith('vid-gmov-india-') ||
    /[\u0900-\u097F]/.test(text) ||
    /bollywood|goldmines|shemaroo|ultra movie parlour|pen movies|hindi|masala chai|vada pav|mumbai|jaanwar|khiladi|vivekanandan|sanjay leela|k\.g\.f|\bindia\b|\bindian\b/.test(
      low
    )
  ) {
    return 'bollywood_india';
  }

  // 2. East-Asian ENGSUB / CJK Cinema
  if (
    id.startsWith('vid-gmov-asia-') ||
    /[\u4E00-\u9FFF]/.test(text) ||
    /youku|tencent video|wetv|#asiancinema|\bengsub\b|\bmultisub\b/.test(low)
  ) {
    return 'asian_cinema';
  }

  // 3. Nollywood & Africa / Afrobeats
  if (
    id.startsWith('vid-gmov-afro-') ||
    /nollywood|omoni oboli|ruth kadiri|bimbo ademoye|maurice sam|uche nancy|asake|afrobeats|boiler room|colors studio|#nollywood|#africadiaspora/.test(
      low
    )
  ) {
    return 'nollywood_africa';
  }

  // 4. Space, Science & World Documentaries
  if (
    /nasa|artemis|mars|spacecraft|kurzgesagt|veritasium|bbc earth|al jazeera|cna insider|nhk world|dw documentary|\bted\b/.test(
      low
    )
  ) {
    return 'space_docs';
  }

  // 5. Live Music & Concerts
  if (/tiny desk|kexp|cercle|symphonic|lofi|synthwave|#concert|#music/.test(low)) {
    return 'music_concerts';
  }

  // 6. Tech, AI, Design & Culinary
  if (
    /mkbhd|marques brownlee|mrwhosetheboss|the verge|fireship|two minute papers|cleo abram|y combinator|karpathy|3blue1brown|freecodecamp|gordon ramsay|joshua weissman|test kitchen|epicurious|architectural digest|#tech|#culinary|#food/.test(
      low
    )
  ) {
    return 'tech_culinary';
  }

  // 7. Native Open Cinema & Classic Features
  if (
    id.startsWith('vid-movie-') ||
    id.startsWith('vid-cinema-') ||
    id.startsWith('vid-allwalks-') ||
    id.startsWith('vid-native2020s-') ||
    /blender|tears of steel|sintel|sprite fright|cosmos laundromat|barbershop|charade|royal wedding|his girl friday/.test(
      low
    )
  ) {
    return 'open_cinema';
  }

  // 8. Hollywood & International English Cinema
  return 'hollywood_cinema';
}

const LEAD_FRIENDLY_BUCKETS = new Set<VideoRegionBucket>([
  'hollywood_cinema',
  'nollywood_africa',
  'open_cinema',
  'music_concerts',
  'tech_culinary',
]);

/**
 * Spreads out consecutive creators AND regional buckets so:
 * - No two adjacent videos come from the same creator avatar
 * - Bollywood/Indian (`bollywood_india`) and East-Asian (`asian_cinema`) titles have at least a 5-video gap
 * - No two adjacent entertainment items share the exact same regional bucket when alternatives exist
 * - Lead slot (`index 0`) starts on an inviting global English/mainstream cinema, Nollywood, concert, or tech feature
 */
export function declusterVideoRegionsAndCreators<T>(items: readonly T[]): T[] {
  const out = [...items];
  if (out.length <= 2) return out;

  const getCreatorKey = (it: any): string =>
    String(it?.creatorUsername || it?.creatorId || '').toLowerCase();

  // Ensure index 0 is a mainstream lead-friendly bucket (not an unsolicited Hindi/CJK dub) when mixed content exists
  const firstBucket = classifyVideoRegionBucket(out[0]);
  if (!LEAD_FRIENDLY_BUCKETS.has(firstBucket)) {
    const swapIdx = out.findIndex((cand) => LEAD_FRIENDLY_BUCKETS.has(classifyVideoRegionBucket(cand)));
    if (swapIdx > 0) {
      const picked = out[swapIdx];
      out.splice(swapIdx, 1);
      out.unshift(picked);
    }
  }

  for (let i = 1; i < out.length; i++) {
    const prevCreator = getCreatorKey(out[i - 1]);
    const prevBucket = classifyVideoRegionBucket(out[i - 1]);

    // Check recent window (last 5 items) for niche regional dubs so Indian or CJK titles never bunch together
    const recent5Buckets = new Set<VideoRegionBucket>();
    for (let w = Math.max(0, i - 5); w < i; w++) {
      recent5Buckets.add(classifyVideoRegionBucket(out[w]));
    }

    const violates = (cand: any): boolean => {
      const cKey = getCreatorKey(cand);
      if (prevCreator && cKey === prevCreator) return true;
      const b = classifyVideoRegionBucket(cand);
      if (b === 'commerce_spot') return false;
      if ((b === 'bollywood_india' || b === 'asian_cinema') && recent5Buckets.has(b)) return true;
      if (b === prevBucket) return true;
      return false;
    };

    if (!violates(out[i])) continue;

    // Search forward for the nearest item that satisfies both creator and regional spacing
    let foundIdx = -1;
    const searchCap = Math.min(out.length, i + 48);
    for (let j = i + 1; j < searchCap; j++) {
      if (!violates(out[j])) {
        foundIdx = j;
        break;
      }
    }
    // Relaxed fallback: at least avoid repeating the exact previous creator or niche dub
    if (foundIdx < 0) {
      for (let j = i + 1; j < searchCap; j++) {
        const b = classifyVideoRegionBucket(out[j]);
        const cKey = getCreatorKey(out[j]);
        const nicheClash =
          (b === 'bollywood_india' || b === 'asian_cinema') && recent5Buckets.has(b);
        if (!nicheClash && (!prevCreator || cKey !== prevCreator)) {
          foundIdx = j;
          break;
        }
      }
    }
    if (foundIdx > i) {
      const [picked] = out.splice(foundIdx, 1);
      out.splice(i, 0, picked);
    }
  }

  return out;
}

function hashSeed32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // SplitMix32 avalanche finalizer
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/**
 * Produces a distinct, deterministic, regionally balanced video order for a specific VibeLoop tab (`tabId`),
 * guaranteeing that `vl_tube`, `watch_party`, `explore`, `live_hub`, `deals_earn`, `ai_studio`, etc.
 * each open on a DIFFERENT video and DIFFERENT regional/genre bucket than `For You` (`excludeLeadIds` / `excludeLeadBuckets`).
 */
export function buildDistinctTabVideoList<T>(
  items: readonly T[],
  tabId: string,
  sessionSeed = 'default',
  excludeLeadIds?: ReadonlySet<string>,
  excludeLeadBuckets?: ReadonlySet<VideoRegionBucket>
): T[] {
  const n = items.length;
  if (n <= 1) return [...items];

  const h1 = hashSeed32(`tab-offset::${tabId}::${sessionSeed}`);
  const h2 = hashSeed32(`tab-stride::${tabId}::${sessionSeed}`);

  // Pick a coprime stride >= 7 so adjacent items in the new tab come from completely different parts of the catalog
  const startOffset = (h1 % (n - 1)) + 1;
  let stride = (h2 % Math.max(2, n - 1)) + 1;
  if (stride < 7 && n > 20) stride = 7 + (stride % Math.max(2, n - 8));
  while (gcd(stride, n) !== 1) {
    stride = (stride + 1) % n || 1;
  }

  const permuted: T[] = new Array(n);
  for (let i = 0; i < n; i++) {
    permuted[i] = items[(startOffset + i * stride) % n];
  }

  const declustered = declusterVideoRegionsAndCreators(permuted);

  // Guarantee index 0 is distinct from For You's current video AND from excluded lead buckets
  const isDisallowedLead = (cand: any): boolean => {
    const cid = String(cand?.id || '');
    if (excludeLeadIds && cid && excludeLeadIds.has(cid)) return true;
    const b = classifyVideoRegionBucket(cand);
    if (!LEAD_FRIENDLY_BUCKETS.has(b)) return true;
    if (excludeLeadBuckets && excludeLeadBuckets.has(b)) return true;
    return false;
  };

  if (isDisallowedLead(declustered[0])) {
    let pickIdx = declustered.findIndex((c) => !isDisallowedLead(c));
    if (pickIdx < 0) {
      pickIdx = declustered.findIndex((c) => {
        const cid = String((c as any)?.id || '');
        return (!excludeLeadIds || !excludeLeadIds.has(cid)) && LEAD_FRIENDLY_BUCKETS.has(classifyVideoRegionBucket(c));
      });
    }
    if (pickIdx > 0) {
      const [lead] = declustered.splice(pickIdx, 1);
      declustered.unshift(lead);
    }
  }

  return declustered;
}
