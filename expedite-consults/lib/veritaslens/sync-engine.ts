import { LIVE_NEWS_RSS_FEEDS, RSSSourceConfig } from '@/lib/veritaslens/rss-sources';
import {
  calculateLexicalLoad,
  calculateSentimentPolarity,
  classifyClaimText,
} from '@/lib/veritaslens/pipeline-engine';
import type {
  CategoryPolarization,
  ClaimRecord,
  DLQRecord,
  FactCheckSubjectFocus,
  KafkaTopicMessage,
  KnowledgeGraphEdge,
  KnowledgeGraphNode,
  LiveFactCheckItem,
  NewsArticle,
  NewsCluster,
  SourceBalanceSummary,
  SpinComparisonCase,
  TVStationScorecard,
} from '@/lib/veritaslens/types';

export interface FeedAuditEntry {
  source: string;
  domain: string;
  category: string;
  status: 'success' | 'failed';
  itemsCount: number;
  error?: string;
}

export interface VeritasSyncPayload {
  status: 'synced';
  timestamp: string;
  durationMs: number;
  totalSourcesPolled: number;
  successfulFeeds: number;
  failedFeeds: number;
  totalArticlesIngested: number;
  totalFactChecksIngested: number;
  multiOutletClustersIdentified: number;
  polarizationIndex: number;
  polarizationByCategory: CategoryPolarization[];
  sourceBalance: SourceBalanceSummary;
  clusters: NewsCluster[];
  factChecks: LiveFactCheckItem[];
  claims: ClaimRecord[];
  scorecards: TVStationScorecard[];
  spinCases: SpinComparisonCase[];
  kafkaMessages: KafkaTopicMessage[];
  dlqRecords: DLQRecord[];
  graphNodes: KnowledgeGraphNode[];
  graphEdges: KnowledgeGraphEdge[];
  feedAuditLog: FeedAuditEntry[];
}

interface ScrapedItem {
  outletId: string;
  outletName: string;
  outletDomain: string;
  biasCategory: RSSSourceConfig['biasCategory'];
  feedCategory: RSSSourceConfig['category'];
  title: string;
  url: string;
  pubDate: string;
  pubMs: number;
  contentSnippet: string;
  fullContent?: string;
  lexicalLoad: number;
  loadedTerms: string[];
  sentiment: number;
}

const MAX_NEWS_AGE_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_FACTCHECK_AGE_MS = 45 * 24 * 60 * 60 * 1000;

const AD_SPAM_PATTERN =
  /\b(0%\s*intro\s*apr|credit\s*card|sponsored\s*content|best\s*mortgage|cash\s*back\s*card|personal\s*loan\s*rates|debt\s*consolidation)\b/i;

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'have', 'will', 'would', 'could',
  'should', 'about', 'after', 'before', 'over', 'into', 'under', 'more', 'most', 'some',
  'than', 'then', 'when', 'what', 'which', 'where', 'while', 'they', 'their', 'them',
  'been', 'being', 'were', 'here', 'there', 'also', 'says', 'said', 'says:', 'report',
  'reports', 'news', 'latest', 'live', 'updates', 'update', 'video', 'watch', 'read',
  'opinion', 'analysis', 'editorial', 'why', 'how', 'who', 'new', 'now', 'just', 'back',
  'year', 'years', 'week', 'weeks', 'month', 'months', 'days', 'today', 'yesterday',
  'makes', 'make', 'made', 'take', 'takes', 'says', 'plan', 'plans', 'calls', 'call',
  'amid', 'near', 'next', 'last', 'first', 'still', 'both', 'many', 'much', 'even',
  'does', 'didn', 'won', 'can', 'not', 'are', 'but', 'all', 'out', 'off', 'one', 'two',
  'three', 'four', 'five', 'president', 'united', 'states', 'american', 'americans',
  'administration', 'official', 'officials', 'house', 'white', 'national', 'federal',
  'trump', 'biden', 'harris', 'democrats', 'republicans', 'democratic', 'republican',
  'gop', 'dems', 'politics', 'political', 'washington', 'america', 'world', 'state',
  'people', 'says', 'told', 'wants', 'want', 'needs', 'need', 'shows', 'show', 'high',
  'says', 'time', 'down', 'away', 'around', 'between', 'against', 'during', 'through',
  'because', 'though', 'without', 'within', 'other', 'another', 'right', 'left', 'part',
  'good', 'better', 'best', 'big', 'biggest', 'top', 'deal', 'talks', 'says', 'warn',
  'warns', 'warning', 'former', 'acting', 'saying', 'look', 'looks', 'face', 'faces',
]);

const SHORT_ENTITY_TOKENS = new Set([
  'ai', 'uk', 'eu', 'un', 'ice', 'fbi', 'doj', 'cia', 'fda', 'epa', 'sec', 'fcc',
  'fed', 'gdp', 'nato', 'iran', 'cuba', 'gaza', 'iraq', 'tax', 'oil', 'war', 'ban',
]);

const HIGH_SIGNAL_ENTITIES = new Set([
  'cuba', 'iran', 'ukraine', 'russia', 'china', 'israel', 'gaza', 'somalia', 'houthis',
  'houthi', 'saudi', 'venezuela', 'greenland', 'canada', 'mexico', 'taiwan', 'serbia',
  'germany', 'korea', 'tariff', 'tariffs', 'chip', 'chips', 'nvidia', 'tiktok',
  'epstein', 'ballroom', 'spacewalk', 'scotus', 'supreme', 'medicare', 'medicaid',
  'inflation', 'recession', 'border', 'immigration', 'deportation', 'sanctuary',
  'fentanyl', 'ceasefire', 'nato', 'vance', 'bessent', 'lutnick', 'rubio', 'hegseth',
  'blanche', 'bondi', 'patel', 'musk', 'desantis', 'newsom', 'pelosi', 'schumer',
  'mcconnell', 'johnson', 'jeffries', 'powell', 'netanyahu', 'zelensky', 'putin',
  'ai', 'ice', 'fbi', 'doj', 'fed', 'shutdown', 'budget', 'debt', 'abortion',
]);

const NAMED_ENTITIES: Record<string, string> = {
  '&apos;': "'",
  '&quot;': '"',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&rsquo;': '’',
  '&lsquo;': '‘',
  '&rdquo;': '”',
  '&ldquo;': '“',
  '&hellip;': '…',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
  '&bull;': '•',
  '&middot;': '·',
};

function decodeEntities(str: string): string {
  if (!str) return '';
  let out = str;
  for (let i = 0; i < 2; i++) {
    out = out
      .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
        const code = parseInt(hex, 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&#(\d+);/g, (_, dec) => {
        const code = parseInt(dec, 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : '';
      })
      .replace(/&[a-z]+;/gi, (ent) => NAMED_ENTITIES[ent.toLowerCase()] ?? ent);
  }
  return out.replace(/\s+/g, ' ').trim();
}

function stripSourceSuffix(title: string): string {
  return title
    .replace(
      /\s+[-–|]\s+(Reuters Fact Check|Reuters|AP News|Associated Press|CNN|WSJ|The Wall Street Journal|Fox News|Newsmax|MS NOW|MSNBC|Vox|BBC News|PBS NewsHour|NPR|Politico|The New York Times|NYT|The Daily Wire|Daily Wire|The Dispatch|Washington Examiner|National Review|The Hill|FactCheck\.org|PolitiFact|Lead Stories|Snopes\.com|Snopes)\s*$/i,
      ''
    )
    .trim();
}

const DEMOCRATIC_FOCUS_PATTERN =
  /\b(democrats?|democratic|biden|harris|jeffries|schumer|newsom|pelosi|ocasio|aoc|sanders|walz|clinton|obama|mamdani|ilhan omar|angie nixon|blue state|california bill)\b/i;

const REPUBLICAN_FOCUS_PATTERN =
  /\b(republicans?|gop|trump|vance|rubio|lutnick|desantis|mcconnell|hegseth|bondi|blanche|rollins|boebert|ernst|mcentee|red state|mike johnson|speaker johnson)\b/i;

const US_POLICY_PATTERN =
  /\b(medicaid|medicare|snap|fed|federal reserve|congress|senate|house bill|supreme court|scotus|tariff|tariffs|social security|fda|cdc|usda|epa|inflation|farm bill|ultraprocessed|voter|election)\b/i;

const NAMED_INDIVIDUALS: Array<[string, RegExp]> = [
  ['trump', /\btrump\b/i],
  ['biden', /\bbiden\b/i],
  ['harris', /\bharris\b/i],
  ['lutnick', /\blutnick\b/i],
  ['vance', /\bvance\b/i],
  ['rubio', /\brubio\b/i],
  ['jeffries', /\bjeffries\b/i],
  ['schumer', /\bschumer\b/i],
  ['newsom', /\bnewsom\b/i],
  ['desantis', /\bdesantis\b/i],
  ['clinton', /\bclinton\b/i],
  ['obama', /\bobama\b/i],
  ['musk', /\bmusk\b/i],
  ['macron', /\bmacron\b/i],
  ['sanders', /\bsanders\b/i],
  ['pelosi', /\bpelosi\b/i],
  ['mcconnell', /\bmcconnell\b/i],
  ['blanche', /\bblanche\b/i],
  ['rollins', /\brollins\b/i],
  ['mamdani', /\bmamdani\b/i],
];

function classifyFactCheckSubject(title: string, summary: string): FactCheckSubjectFocus {
  const text = `${title} ${summary}`;
  const mentionsDem = DEMOCRATIC_FOCUS_PATTERN.test(text);
  const mentionsRep = REPUBLICAN_FOCUS_PATTERN.test(text);
  if (mentionsDem && mentionsRep) return 'Bipartisan / Policy';
  if (mentionsDem) return 'Democratic / Left';
  if (mentionsRep) return 'Republican / Right';
  if (US_POLICY_PATTERN.test(text)) return 'Bipartisan / Policy';
  return 'Global & Public';
}

function extractNamedIndividual(title: string): string | null {
  for (const [key, pattern] of NAMED_INDIVIDUALS) {
    if (pattern.test(title)) return key;
  }
  return null;
}

function getBiasWing(bias: RSSSourceConfig['biasCategory']): 'left' | 'center' | 'right' {
  if (bias === 'Left' || bias === 'Lean_Left') return 'left';
  if (bias === 'Right' || bias === 'Lean_Right') return 'right';
  return 'center';
}

function rotateBySource(items: LiveFactCheckItem[]): LiveFactCheckItem[] {
  const bySource = new Map<string, LiveFactCheckItem[]>();
  for (const item of items) {
    const bucket = bySource.get(item.sourceName) || [];
    bucket.push(item);
    bySource.set(item.sourceName, bucket);
  }
  const queues = Array.from(bySource.values());
  const out: LiveFactCheckItem[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const q of queues) {
      if (q.length > 0) {
        out.push(q.shift()!);
        added = true;
      }
    }
  }
  return out;
}

function balanceFactChecks(items: LiveFactCheckItem[]): LiveFactCheckItem[] {
  const order: FactCheckSubjectFocus[] = [
    'Bipartisan / Policy',
    'Democratic / Left',
    'Republican / Right',
    'Global & Public',
  ];

  const buckets = new Map<FactCheckSubjectFocus, LiveFactCheckItem[]>();
  for (const focus of order) {
    buckets.set(
      focus,
      rotateBySource(items.filter((i) => (i.subjectFocus || 'Global & Public') === focus))
    );
  }

  const featured: LiveFactCheckItem[] = [];
  const deferred: LiveFactCheckItem[] = [];
  const personCounts = new Map<string, number>();

  // First pass: round-robin across all 4 focus groups, capping any single person at 2 slots in top 12
  let madeProgress = true;
  while (featured.length < 12 && madeProgress) {
    madeProgress = false;
    for (const focus of order) {
      if (featured.length >= 12) break;
      const q = buckets.get(focus)!;
      while (q.length > 0) {
        const candidate = q.shift()!;
        const person = extractNamedIndividual(candidate.title);
        if (person && (personCounts.get(person) || 0) >= 2) {
          deferred.push(candidate);
          continue;
        }
        featured.push(candidate);
        if (person) personCounts.set(person, (personCounts.get(person) || 0) + 1);
        madeProgress = true;
        break;
      }
    }
  }

  // Remaining items round-robined across focus groups, then deferred items (nothing is deleted)
  const remainder: LiveFactCheckItem[] = [];
  let remProgress = true;
  while (remProgress) {
    remProgress = false;
    for (const focus of order) {
      const q = buckets.get(focus)!;
      if (q.length > 0) {
        remainder.push(q.shift()!);
        remProgress = true;
      }
    }
  }

  return [...featured, ...remainder, ...deferred];
}

function cleanRawRssText(raw: string, fallbackTitle: string): string {
  if (!raw) return fallbackTitle;
  const cleaned = decodeEntities(raw)
    .replace(/<[^>]*>/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/(target|href|rel|oc|class|style)=["']?[^"'\s>]*["']?/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const strippedEcho = stripSourceSuffix(cleaned);
  if (
    !strippedEcho ||
    strippedEcho.length < 20 ||
    strippedEcho.startsWith('=') ||
    strippedEcho.startsWith('_blank') ||
    strippedEcho.toLowerCase() === fallbackTitle.toLowerCase() ||
    (strippedEcho.toLowerCase().startsWith(fallbackTitle.toLowerCase().slice(0, 32)) &&
      strippedEcho.length < fallbackTitle.length + 28)
  ) {
    return fallbackTitle;
  }

  return strippedEcho.slice(0, 320);
}

function cleanFullRssContent(raw: string): string | undefined {
  if (!raw) return undefined;
  const withBreaks = raw
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote)>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ');
  const parts = withBreaks
    .split(/\n{2,}/)
    .map((p) => decodeEntities(p.replace(/<[^>]+>/g, ' ')))
    .filter((p) => p.length >= 25);
  if (parts.length === 0) return undefined;
  return parts.join('\n\n').slice(0, 8000);
}

function parseXmlItems(xmlText: string, source: RSSSourceConfig, nowMs: number): ScrapedItem[] {
  const items: ScrapedItem[] = [];
  const seenTitles = new Set<string>();
  const rawBlocks = [
    ...(xmlText.match(/<item[\s>][\s\S]*?<\/item>/gi) || []),
    ...(xmlText.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || []),
  ];

  const maxAge = source.category === 'FactCheck' ? MAX_FACTCHECK_AGE_MS : MAX_NEWS_AGE_MS;

  for (const block of rawBlocks.slice(0, 20)) {
    const titleMatch = block.match(/<title[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/title>/i);
    const linkMatch =
      block.match(/<link[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/link>/i) ||
      block.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i) ||
      block.match(/<guid[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/guid>/i);
    const descMatch =
      block.match(/<description[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/description>/i) ||
      block.match(/<summary[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/summary>/i);
    const contentMatch =
      block.match(/<content:encoded[^>]*>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/content:encoded>/i) ||
      block.match(/<content(?:\s[^>]*)?>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([\s\S]*?))<\/content>/i);
    const dateMatch =
      block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) ||
      block.match(/<published[^>]*>([\s\S]*?)<\/published>/i) ||
      block.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i);

    const rawTitle = decodeEntities(titleMatch?.[1] || titleMatch?.[2] || '');
    const title = stripSourceSuffix(rawTitle);
    const url = (linkMatch?.[1] || linkMatch?.[2] || '').trim();
    const rawDesc = descMatch?.[1] || descMatch?.[2] || '';
    const rawContent = contentMatch?.[1] || contentMatch?.[2] || '';
    const dateStr = (dateMatch?.[1] || '').trim();

    if (!title || title.length < 12 || /^[-–—\s]/.test(title)) continue;
    if (!url.startsWith('http://') && !url.startsWith('https://')) continue;
    if (AD_SPAM_PATTERN.test(title) || AD_SPAM_PATTERN.test(rawDesc)) continue;

    const parsedMs = dateStr ? Date.parse(dateStr) : NaN;
    if (!Number.isFinite(parsedMs)) continue;
    if (nowMs - parsedMs > maxAge) continue;
    if (parsedMs > nowMs + 2 * 60 * 60 * 1000) continue;

    const normKey = title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seenTitles.has(normKey)) continue;
    seenTitles.add(normKey);

    const contentSnippet = cleanRawRssText(rawDesc, title);
    const fullContent = cleanFullRssContent(rawContent);
    const lex = calculateLexicalLoad(`${title} ${contentSnippet}`);
    const sentiment = calculateSentimentPolarity(`${title} ${contentSnippet}`);

    items.push({
      outletId: source.id,
      outletName: source.name,
      outletDomain: source.domain,
      biasCategory: source.biasCategory,
      feedCategory: source.category,
      title,
      url,
      pubDate: new Date(parsedMs).toISOString(),
      pubMs: parsedMs,
      contentSnippet,
      fullContent,
      lexicalLoad: lex.score,
      loadedTerms: lex.loadedWordsFound,
      sentiment,
    });

    if (items.length >= 10) break;
  }

  return items;
}

function tokenizeTitle(title: string): string[] {
  const words = title
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const tokens = new Set<string>();
  for (const w of words) {
    if (SHORT_ENTITY_TOKENS.has(w)) {
      tokens.add(w);
    } else if (w.length >= 4 && !STOPWORDS.has(w)) {
      tokens.add(w);
    }
  }
  return Array.from(tokens);
}

function inferCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/\b(cuba|iran|ukraine|russia|israel|gaza|nato|china|saudi|somalia|houthi|houthis|serbia|foreign|ambassador|diplomacy|war|military|pentagon|strikes)\b/.test(lower)) {
    return 'Foreign Policy';
  }
  if (/\b(ai|a\.i\.|artificial intelligence|chip|chips|nvidia|tiktok|tech|semiconductor|cyber|algorithm|openai|meta|google|spacewalk|nasa)\b/.test(lower)) {
    return 'Tech & AI';
  }
  if (/\b(tariff|tariffs|inflation|fed|federal reserve|economy|economic|jobs|tax|taxes|budget|debt|shutdown|market|markets|stocks|gdp|prices|trade|housing)\b/.test(lower)) {
    return 'Economy';
  }
  if (/\b(immigration|border|ice|migrant|migrants|deport|deportation|sanctuary|asylum|dhs|cbp)\b/.test(lower)) {
    return 'Immigration';
  }
  if (/\b(supreme court|scotus|judge|court|ruling|lawsuit|indict|indictment|prosecutor|justice|doj|fbi|constitutional|trial|appeal)\b/.test(lower)) {
    return 'Courts & Law';
  }
  return 'Politics';
}

function inferFactCheckRating(title: string): {
  ratingLabel: string;
  verdictTone: LiveFactCheckItem['verdictTone'];
} {
  const lower = title.toLowerCase();
  if (
    /\b(false|wrong|fake|pants on fire|falsehood|falsehoods|aren['’]t|not true|no evidence|debunk|fabricated|hoax|did not|didn['’]t|is not)\b/.test(
      lower
    )
  ) {
    return { ratingLabel: 'False / Disputed', verdictTone: 'false' };
  }
  if (
    /\b(misleading|twists|twist|omits|exaggerat|largely disagree|disagree|half true|mostly false|needs context|out of context|cherry-pick|flawed|spins|spin)\b/.test(
      lower
    )
  ) {
    return { ratingLabel: 'Misleading / Context Needed', verdictTone: 'mixed' };
  }
  if (/\b(verified|accurate|confirmed|mostly true|true)\b/.test(lower)) {
    return { ratingLabel: 'Verified', verdictTone: 'verified' };
  }
  return { ratingLabel: 'Published Fact-Check', verdictTone: 'review' };
}

function formatClusterDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface RawCluster {
  clusterKey: string;
  topicTokens: string[];
  articles: ScrapedItem[];
}

function buildClusters(newsItems: ScrapedItem[]): RawCluster[] {
  const sorted = [...newsItems].sort((a, b) => b.pubMs - a.pubMs);
  const clusters: { tokenSet: Set<string>; entitySet: Set<string>; articles: ScrapedItem[] }[] = [];

  for (const item of sorted) {
    const tokens = tokenizeTitle(item.title);
    const tokenSet = new Set(tokens);
    const entitySet = new Set(tokens.filter((t) => HIGH_SIGNAL_ENTITIES.has(t)));

    let bestIdx = -1;
    let bestScore = 0;

    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i];
      let sharedAll = 0;
      let sharedEntities = 0;
      for (const t of tokenSet) {
        if (c.tokenSet.has(t)) sharedAll++;
      }
      for (const e of entitySet) {
        if (c.entitySet.has(e)) sharedEntities++;
      }

      const isMatch = sharedAll >= 2 || sharedEntities >= 1;
      if (isMatch) {
        const score = sharedEntities * 3 + sharedAll;
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
    }

    if (bestIdx >= 0) {
      clusters[bestIdx].articles.push(item);
      let sharedWithSeed = 0;
      for (const t of tokenSet) {
        if (clusters[bestIdx].tokenSet.has(t)) sharedWithSeed++;
      }
      if (sharedWithSeed >= 2) {
        tokens.forEach((t) => clusters[bestIdx].tokenSet.add(t));
      }
    } else {
      clusters.push({ tokenSet, entitySet, articles: [item] });
    }
  }

  return clusters
    .filter((c) => {
      const distinctOutlets = new Set(c.articles.map((a) => a.outletId)).size;
      return c.articles.length >= 2 && distinctOutlets >= 2;
    })
    .map((c) => {
      const freq = new Map<string, number>();
      for (const art of c.articles) {
        for (const t of tokenizeTitle(art.title)) {
          freq.set(t, (freq.get(t) || 0) + 1);
        }
      }
      const topTokens = Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([tok]) => tok);

      return {
        clusterKey: topTokens.slice(0, 2).join('-') || 'live-story',
        topicTokens: topTokens,
        articles: c.articles.sort((a, b) => b.pubMs - a.pubMs),
      };
    })
    .sort((a, b) => {
      const outletsA = new Set(a.articles.map((x) => x.outletId)).size;
      const outletsB = new Set(b.articles.map((x) => x.outletId)).size;
      if (outletsB !== outletsA) return outletsB - outletsA;
      return (b.articles[0]?.pubMs || 0) - (a.articles[0]?.pubMs || 0);
    })
    .slice(0, 14);
}

let cachedSync: { payload: VeritasSyncPayload; cachedAt: number } | null = null;
let inFlightSync: Promise<VeritasSyncPayload> | null = null;

async function fetchAndBuildSyncPayload(): Promise<VeritasSyncPayload> {
  const startTime = Date.now();
  const nowMs = startTime;
  const nowIso = new Date(nowMs).toISOString();

  const feedAuditLog: FeedAuditEntry[] = [];
  const allScrapedItems: ScrapedItem[] = [];

  await Promise.allSettled(
    LIVE_NEWS_RSS_FEEDS.map(async (source) => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 7000);
        const response = await fetch(source.rssUrl, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (compatible; VeritasLens/3.0; +https://expedite-consults-production.up.railway.app/veritaslens)',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
          },
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} ${response.statusText}`);
        }

        const xmlText = await response.text();
        const items = parseXmlItems(xmlText, source, nowMs);
        allScrapedItems.push(...items);

        feedAuditLog.push({
          source: source.name,
          domain: source.domain,
          category: source.category,
          status: items.length > 0 ? 'success' : 'failed',
          itemsCount: items.length,
          error: items.length === 0 ? 'No fresh items within retention window' : undefined,
        });
      } catch (err: any) {
        feedAuditLog.push({
          source: source.name,
          domain: source.domain,
          category: source.category,
          status: 'failed',
          itemsCount: 0,
          error: err?.message || 'Network timeout',
        });
      }
    })
  );

  const newsItems = allScrapedItems.filter((item) => item.feedCategory !== 'FactCheck');
  const factCheckRaw = allScrapedItems
    .filter((item) => item.feedCategory === 'FactCheck')
    .sort((a, b) => b.pubMs - a.pubMs);

  const seenFc = new Set<string>();
  const rawFactChecks: LiveFactCheckItem[] = [];
  for (const fc of factCheckRaw) {
    if (
      fc.outletId === 'rss-ap-factcheck' &&
      !/\b(fact\s*focus|fact\s*check|fact-check)\b/i.test(fc.title)
    ) {
      continue;
    }
    const key = fc.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (seenFc.has(key)) continue;
    seenFc.add(key);
    const { ratingLabel, verdictTone } = inferFactCheckRating(fc.title);
    const subjectFocus = classifyFactCheckSubject(fc.title, fc.contentSnippet);
    rawFactChecks.push({
      id: `fc-${fc.outletId}-${rawFactChecks.length + 1}`,
      title: fc.title,
      summary: fc.contentSnippet,
      sourceName: fc.outletName,
      sourceDomain: fc.outletDomain,
      url: fc.url,
      publishedAt: fc.pubDate,
      category: inferCategory(`${fc.title} ${fc.contentSnippet}`),
      ratingLabel,
      verdictTone,
      subjectFocus,
      lexicalLoad: fc.lexicalLoad,
      sentimentScore: fc.sentiment,
      loadedTerms: fc.loadedTerms,
      fullContent: fc.fullContent,
    });
  }

  const factChecks = balanceFactChecks(rawFactChecks);

  const newsFeeds = LIVE_NEWS_RSS_FEEDS.filter((f) => f.category !== 'FactCheck');
  const factCheckFeeds = LIVE_NEWS_RSS_FEEDS.filter((f) => f.category === 'FactCheck');
  const sourceBalance: SourceBalanceSummary = {
    leftFeeds: newsFeeds.filter((f) => getBiasWing(f.biasCategory) === 'left').length,
    centerFeeds: newsFeeds.filter((f) => getBiasWing(f.biasCategory) === 'center').length,
    rightFeeds: newsFeeds.filter((f) => getBiasWing(f.biasCategory) === 'right').length,
    factCheckFeeds: factCheckFeeds.length,
    leftArticles: newsItems.filter((a) => getBiasWing(a.biasCategory) === 'left').length,
    centerArticles: newsItems.filter((a) => getBiasWing(a.biasCategory) === 'center').length,
    rightArticles: newsItems.filter((a) => getBiasWing(a.biasCategory) === 'right').length,
    factCheckByFocus: {
      democratic: factChecks.filter((f) => f.subjectFocus === 'Democratic / Left').length,
      republican: factChecks.filter((f) => f.subjectFocus === 'Republican / Right').length,
      bipartisanPolicy: factChecks.filter((f) => f.subjectFocus === 'Bipartisan / Policy').length,
      globalPublic: factChecks.filter((f) => f.subjectFocus === 'Global & Public').length,
    },
  };

  const rawClusters = buildClusters(newsItems);

  const clusters: NewsCluster[] = rawClusters.map((rc, idx) => {
    const distinctOutletArts: ScrapedItem[] = [];
    const usedOutlets = new Set<string>();
    for (const a of rc.articles) {
      if (!usedOutlets.has(a.outletId)) {
        usedOutlets.add(a.outletId);
        distinctOutletArts.push(a);
      }
    }

    const leftCount = distinctOutletArts.filter(
      (a) => a.biasCategory === 'Left' || a.biasCategory === 'Lean_Left'
    ).length;
    const rightCount = distinctOutletArts.filter(
      (a) => a.biasCategory === 'Right' || a.biasCategory === 'Lean_Right'
    ).length;
    const centerCount = distinctOutletArts.filter((a) => a.biasCategory === 'Center').length;
    const total = distinctOutletArts.length;

    const leftPct = Math.round((leftCount / total) * 100);
    const rightPct = Math.round((rightCount / total) * 100);
    const centerPct = Math.max(0, 100 - leftPct - rightPct);

    let blindspotType: NewsCluster['blindspotType'] = 'Balanced';
    if (rightPct >= 65 && leftPct <= 15) blindspotType = 'Left_Blindspot';
    else if (leftPct >= 65 && rightPct <= 15) blindspotType = 'Right_Blindspot';

    const neutralArt =
      distinctOutletArts.find((a) => a.biasCategory === 'Center') ||
      [...distinctOutletArts].sort((a, b) => a.lexicalLoad - b.lexicalLoad)[0];

    const repTitle = neutralArt?.title || distinctOutletArts[0].title;
    const category = inferCategory(
      `${repTitle} ${distinctOutletArts.map((a) => a.title).join(' ')}`
    );
    const latestPub = distinctOutletArts.reduce(
      (max, a) => (a.pubMs > max ? a.pubMs : max),
      0
    );

    const asymmetryReason =
      blindspotType === 'Left_Blindspot'
        ? `Covered by ${rightCount} Right-leaning outlet${rightCount === 1 ? '' : 's'} and ${centerCount} Center outlet${centerCount === 1 ? '' : 's'} in this live sync, with ${leftCount === 0 ? 'no' : leftCount} Left-leaning pickup.`
        : blindspotType === 'Right_Blindspot'
          ? `Covered by ${leftCount} Left-leaning outlet${leftCount === 1 ? '' : 's'} and ${centerCount} Center outlet${centerCount === 1 ? '' : 's'} in this live sync, with ${rightCount === 0 ? 'no' : rightCount} Right-leaning pickup.`
          : `Covered across ${total} outlets in this live sync (${leftCount} Left, ${centerCount} Center, ${rightCount} Right).`;

    const clusterId = `live-clust-${idx + 1}`;
    const articles: NewsArticle[] = distinctOutletArts.map((art, aIdx) => ({
      id: `live-art-${idx + 1}-${aIdx + 1}`,
      outletId: art.outletId,
      outletName: art.outletName,
      title: art.title,
      url: art.url,
      publishedAt: art.pubDate,
      author: `${art.outletName} Desk`,
      cleanedContent: art.contentSnippet,
      lexicalLoad: art.lexicalLoad,
      sentimentScore: art.sentiment,
      biasAlignment: art.biasCategory,
      clusterId,
      primarySubject: rc.clusterKey,
      fullContent: art.fullContent,
    }));

    return {
      id: clusterId,
      representativeTitle: repTitle,
      category,
      year: new Date(latestPub || nowMs).getUTCFullYear(),
      firstReportedAt: new Date(latestPub || nowMs).toISOString(),
      leftCoveragePct: leftPct,
      centerCoveragePct: centerPct,
      rightCoveragePct: rightPct,
      totalArticlesCount: total,
      blindspotType,
      asymmetryReason,
      rawWireFactSummary: neutralArt.contentSnippet,
      rawWireFact: neutralArt.contentSnippet,
      rawWireSource: neutralArt.outletName,
      groundTruthSource: `${neutralArt.outletName} (${formatClusterDateLabel(neutralArt.pubDate)})`,
      groundTruthType: neutralArt.biasCategory === 'Center' ? 'Neutral Wire Report' : 'Lowest-Spin Report',
      groundTruthUrl: neutralArt.url,
      articles,
    };
  });

  const asymmetricTotal = clusters.filter((c) => c.blindspotType !== 'Balanced').length;
  const polarizationIndex =
    clusters.length > 0 ? Number(((asymmetricTotal / clusters.length) * 100).toFixed(1)) : 0;

  const categoryMap = new Map<string, { total: number; asymmetric: number }>();
  for (const c of clusters) {
    const entry = categoryMap.get(c.category) || { total: 0, asymmetric: 0 };
    entry.total += 1;
    if (c.blindspotType !== 'Balanced') entry.asymmetric += 1;
    categoryMap.set(c.category, entry);
  }
  const polarizationByCategory: CategoryPolarization[] = Array.from(categoryMap.entries())
    .map(([category, v]) => ({
      category,
      score: Number(((v.asymmetric / v.total) * 100).toFixed(1)),
      clusterCount: v.total,
      asymmetricCount: v.asymmetric,
    }))
    .sort((a, b) => b.score - a.score || b.clusterCount - a.clusterCount);

  const leftNewsPool = newsItems
    .filter((a) => getBiasWing(a.biasCategory) === 'left')
    .sort((a, b) => b.pubMs - a.pubMs)
    .slice(0, 4);
  const centerNewsPool = newsItems
    .filter((a) => getBiasWing(a.biasCategory) === 'center')
    .sort((a, b) => b.pubMs - a.pubMs)
    .slice(0, 4);
  const rightNewsPool = newsItems
    .filter((a) => getBiasWing(a.biasCategory) === 'right')
    .sort((a, b) => b.pubMs - a.pubMs)
    .slice(0, 4);

  const balancedNewsClaims: ScrapedItem[] = [];
  for (let i = 0; i < 4; i++) {
    if (centerNewsPool[i]) balancedNewsClaims.push(centerNewsPool[i]);
    if (leftNewsPool[i]) balancedNewsClaims.push(leftNewsPool[i]);
    if (rightNewsPool[i]) balancedNewsClaims.push(rightNewsPool[i]);
  }

  const claimSources = [
    ...factChecks.slice(0, 8).map((fc) => ({
      id: fc.id,
      articleId: fc.id,
      outletName: fc.sourceName,
      sentence: fc.title,
      url: fc.url,
      publishedAt: fc.publishedAt,
      snippet: fc.summary,
      evidenceStatus:
        fc.verdictTone === 'verified'
          ? ('Supported' as const)
          : fc.verdictTone === 'false'
            ? ('Contradicted' as const)
            : fc.verdictTone === 'mixed'
              ? ('Mixed' as const)
              : ('Unverified' as const),
      evidenceScore:
        fc.verdictTone === 'verified' ? 92 : fc.verdictTone === 'false' ? 18 : fc.verdictTone === 'mixed' ? 50 : 65,
      isFactCheck: true,
    })),
    ...balancedNewsClaims.map((art, idx) => ({
      id: `clm-news-${idx + 1}`,
      articleId: `news-${idx + 1}`,
      outletName: art.outletName,
      sentence: art.title,
      url: art.url,
      publishedAt: art.pubDate,
      snippet: art.contentSnippet,
      evidenceStatus: 'Unverified' as const,
      evidenceScore: Math.round((1 - art.lexicalLoad) * 80),
      isFactCheck: false,
    })),
  ];

  const claims: ClaimRecord[] = claimSources.map((src) => {
    const cls = classifyClaimText(src.sentence);
    const lex = calculateLexicalLoad(src.sentence);
    return {
      id: src.id,
      articleId: src.articleId,
      outletName: src.outletName,
      sentence: src.sentence,
      primaryLabel: cls.primaryLabel,
      secondaryLabel: cls.secondaryLabel,
      confidence: src.isFactCheck ? 0.94 : Math.max(0.55, Number((cls.confidence - lex.score * 0.4).toFixed(2))),
      extractedTriplet: cls.triplet,
      evidenceScore: src.evidenceScore,
      evidenceStatus: src.evidenceStatus,
      evidenceDetails: [
        {
          source: src.outletName,
          qualityScore: src.isFactCheck ? 95 : 75,
          notes: src.snippet,
          isOfficialRecord: src.isFactCheck,
          title: src.sentence,
          url: src.url,
        },
      ],
      reviewStatus: !src.isFactCheck && cls.confidence < 0.72 ? 'Pending_Review' : 'Auto_Accepted',
      lineage: {
        originArticleUrl: src.url,
        originOutlet: src.outletName,
        ingestionTimestamp: src.publishedAt,
        tokenizer: 'word-boundary-lexical',
        classificationModel: 'VeritasLens-Lexical-v1',
        extractionModel: 'Deterministic-Rule-Extractor',
        entityModel: 'Live-RSS-Matcher',
        confidenceContributions: [
          {
            factor: src.isFactCheck ? 'Published independent fact-check feed' : 'Live newsroom headline feed',
            weight: src.isFactCheck ? 25 : 10,
          },
          {
            factor: lex.loadedWordsFound.length > 0 ? `Loaded terms detected (${lex.loadedWordsFound.join(', ')})` : 'Neutral headline wording',
            weight: lex.loadedWordsFound.length > 0 ? -15 : 12,
          },
        ],
        lastAuditTimestamp: nowIso,
      },
    };
  });

  const todayWindow = `Live RSS Window · ${formatClusterDateLabel(nowIso)}`;
  // Cross-spectrum major clusters: covered by at least 2 distinct bias wings (Left, Center, Right)
  const majorClusters = clusters.filter((c) => {
    const wings = new Set(c.articles.map((a) => getBiasWing(a.biasAlignment)));
    return c.totalArticlesCount >= 3 && wings.size >= 2;
  });
  const scorecards: TVStationScorecard[] = newsFeeds
    .map((feed) => {
      const feedArts = newsItems.filter((a) => a.outletId === feed.id);
      if (feedArts.length === 0) return null;

      const avgLexPct = Math.round(
        (feedArts.reduce((sum, a) => sum + a.lexicalLoad, 0) / feedArts.length) * 100
      );
      const allLoaded = Array.from(new Set(feedArts.flatMap((a) => a.loadedTerms))).slice(0, 6);

      const omittedClusters = majorClusters.filter(
        (c) => !c.articles.some((a) => a.outletId === feed.id)
      );
      const omissionsCount = Math.min(omittedClusters.length, 6);
      const omissionsDeduct = omissionsCount * 5;
      const highSpin = avgLexPct >= 4 || allLoaded.length >= 3;
      const spinDeduct = highSpin ? 10 : 0;
      const finalScore = Math.max(40, 100 - omissionsDeduct - spinDeduct);

      let grade: TVStationScorecard['grade'] = 'F';
      if (finalScore >= 90) grade = 'A';
      else if (finalScore >= 80) grade = 'B';
      else if (finalScore >= 70) grade = 'C';
      else if (finalScore >= 60) grade = 'D';

      return {
        id: `sc-live-${feed.id}`,
        networkName: feed.name,
        trackingPeriod: `${todayWindow} (${feedArts.length} articles)`,
        baseScore: 100,
        deductions: {
          storyOmissions: {
            count: omissionsCount,
            pointsDeducted: omissionsDeduct,
            details:
              omittedClusters.length > 0
                ? omittedClusters.slice(0, 3).map((c) => `Not in current feed: ${c.representativeTitle}`)
                : ['Covered all major multi-outlet stories in this sync window'],
          },
          factToOpinionRatio: {
            opinionPercentage: Math.min(60, avgLexPct * 4),
            pointsDeducted: 0,
            details: `Avg loaded-word rate across ${feedArts.length} live headlines: ${avgLexPct}% (RSS metadata only — full broadcast ratios require transcripts).`,
          },
          linguisticLoad: {
            persistentSpinDetected: highSpin,
            pointsDeducted: spinDeduct,
            flaggedTerms: allLoaded.map((w) => `"${w}"`),
          },
          correctionTransparency: {
            unretractedErrors: 0,
            pointsDeducted: 0,
            details: 'Not tracked via RSS headline sync',
          },
        },
        finalScore,
        grade,
        keyAnalyticalFindings: `Computed from ${feedArts.length} live ${feed.name} items published in the current sync window. Average lexical load: ${avgLexPct}%. Covered ${majorClusters.length - omittedClusters.length}/${majorClusters.length} major multi-outlet story clusters.`,
      } satisfies TVStationScorecard;
    })
    .filter((sc): sc is TVStationScorecard => sc !== null)
    .sort((a, b) => b.finalScore - a.finalScore);

  const spinCases: SpinComparisonCase[] = clusters
    .filter(
      (c) =>
        c.articles.some((a) => a.biasAlignment === 'Left' || a.biasAlignment === 'Lean_Left') &&
        c.articles.some((a) => a.biasAlignment === 'Right' || a.biasAlignment === 'Lean_Right')
    )
    .slice(0, 6)
    .map((c, idx) => {
      const leftArt = c.articles.find(
        (a) => a.biasAlignment === 'Left' || a.biasAlignment === 'Lean_Left'
      )!;
      const rightArt = c.articles.find(
        (a) => a.biasAlignment === 'Right' || a.biasAlignment === 'Lean_Right'
      )!;
      const leftLex = calculateLexicalLoad(`${leftArt.title} ${leftArt.cleanedContent}`);
      const rightLex = calculateLexicalLoad(`${rightArt.title} ${rightArt.cleanedContent}`);

      return {
        id: `spin-live-${idx + 1}`,
        topic: c.representativeTitle,
        groundTruthText: c.rawWireFactSummary,
        leftHeadline: leftArt.title,
        leftOutlet: leftArt.outletName,
        leftFramingAnalysis:
          leftLex.loadedWordsFound.length > 0
            ? `Uses loaded terms (${leftLex.loadedWordsFound.join(', ')}) with lexical load ${(leftLex.score * 100).toFixed(1)}%.`
            : `Measured lexical load ${(leftLex.score * 100).toFixed(1)}% (${leftArt.outletName}).`,
        leftLoadedWords: leftLex.loadedWordsFound.length > 0 ? leftLex.loadedWordsFound : ['neutral wording'],
        rightHeadline: rightArt.title,
        rightOutlet: rightArt.outletName,
        rightFramingAnalysis:
          rightLex.loadedWordsFound.length > 0
            ? `Uses loaded terms (${rightLex.loadedWordsFound.join(', ')}) with lexical load ${(rightLex.score * 100).toFixed(1)}%.`
            : `Measured lexical load ${(rightLex.score * 100).toFixed(1)}% (${rightArt.outletName}).`,
        rightLoadedWords: rightLex.loadedWordsFound.length > 0 ? rightLex.loadedWordsFound : ['neutral wording'],
        omissionsAnalysis: `${c.asymmetryReason} Reference wire: ${c.rawWireSource}.`,
      };
    });

  const kafkaMessages: KafkaTopicMessage[] = allScrapedItems
    .sort((a, b) => b.pubMs - a.pubMs)
    .slice(0, 24)
    .map((art, idx) => ({
      id: `live-ev-${idx + 1}`,
      topic: art.feedCategory === 'FactCheck' ? 'evidence.discovered' : 'articles.raw',
      timestamp: art.pubDate,
      partition: idx % 3,
      offset: idx + 1,
      key: art.outletId,
      payload: {
        outlet: art.outletName,
        title: art.title,
        url: art.url,
        bias: art.biasCategory,
        lexicalLoad: art.lexicalLoad,
        sentiment: art.sentiment,
      },
      status: 'PROCESSED',
    }));

  const dlqRecords: DLQRecord[] = feedAuditLog
    .filter((log) => log.status === 'failed')
    .map((log, idx) => ({
      id: `dlq-feed-${idx + 1}`,
      messageId: `feed-${log.domain}`,
      originalTopic: 'articles.raw',
      error: `${log.source}: ${log.error || 'Feed returned no items'}`,
      errorCategory: 'Network_Timeout',
      retryCount: 1,
      timestamp: nowIso,
      payload: { source: log.source, domain: log.domain, category: log.category },
      resolved: false,
    }));

  const graphNodes: KnowledgeGraphNode[] = [];
  const graphEdges: KnowledgeGraphEdge[] = [];
  const topGraphClusters = clusters.slice(0, 3);
  const usedNodeIds = new Set<string>();

  topGraphClusters.forEach((c, cIdx) => {
    const cy = 92 + cIdx * 155;
    const cNodeId = `gn-clust-${cIdx + 1}`;
    graphNodes.push({
      id: cNodeId,
      label: c.representativeTitle.length > 28 ? c.representativeTitle.slice(0, 26) + '...' : c.representativeTitle,
      type: 'Claim',
      properties: {
        category: c.category,
        outlets: c.totalArticlesCount,
        split: `L ${c.leftCoveragePct}% / C ${c.centerCoveragePct}% / R ${c.rightCoveragePct}%`,
        published: formatClusterDateLabel(c.firstReportedAt),
        url: c.groundTruthUrl,
      },
      x: 380,
      y: cy,
    });
    usedNodeIds.add(cNodeId);

    c.articles.slice(0, 2).forEach((art, aIdx) => {
      const aNodeId = `gn-art-${cIdx + 1}-${aIdx + 1}`;
      if (!usedNodeIds.has(aNodeId)) {
        graphNodes.push({
          id: aNodeId,
          label: `${art.outletName}: ${art.title.slice(0, 14)}...`,
          type: 'Article',
          properties: {
            outlet: art.outletName,
            bias: art.biasAlignment,
            spinPct: `${Math.round(art.lexicalLoad * 100)}%`,
            published: formatClusterDateLabel(art.publishedAt),
            url: art.url,
          },
          x: 120,
          y: cy - 38 + aIdx * 76,
        });
        usedNodeIds.add(aNodeId);
      }
      graphEdges.push({
        id: `ge-art-${cIdx}-${aIdx}`,
        source: aNodeId,
        target: cNodeId,
        relation: 'GENERATED_FROM',
      });
    });

    const cTokens = new Set(tokenizeTitle(c.representativeTitle));
    const matchedFc = factChecks.find((fc) => {
      const fcTokens = tokenizeTitle(fc.title);
      return fcTokens.some((t) => HIGH_SIGNAL_ENTITIES.has(t) && cTokens.has(t));
    });

    const evNodeId = `gn-ev-${cIdx + 1}`;
    if (matchedFc) {
      graphNodes.push({
        id: evNodeId,
        label: `${matchedFc.sourceName}: ${matchedFc.ratingLabel.slice(0, 14)}`,
        type: 'Evidence',
        properties: {
          source: matchedFc.sourceName,
          rating: matchedFc.ratingLabel,
          headline: matchedFc.title,
          published: formatClusterDateLabel(matchedFc.publishedAt),
          url: matchedFc.url,
        },
        x: 630,
        y: cy,
      });
      graphEdges.push({
        id: `ge-ev-${cIdx}`,
        source: evNodeId,
        target: cNodeId,
        relation: matchedFc.verdictTone === 'false' ? 'CONTRADICTED_BY' : 'SUPPORTED_BY',
      });
    } else {
      graphNodes.push({
        id: evNodeId,
        label: `${c.rawWireSource}`,
        type: 'Entity',
        properties: {
          reference: c.groundTruthType || 'Primary Outlet',
          published: formatClusterDateLabel(c.firstReportedAt),
          url: c.groundTruthUrl,
        },
        x: 630,
        y: cy,
      });
      graphEdges.push({
        id: `ge-ent-${cIdx}`,
        source: cNodeId,
        target: evNodeId,
        relation: 'RESOLVED_AS',
      });
    }
  });

  const successfulFeeds = feedAuditLog.filter((r) => r.status === 'success').length;
  const failedFeeds = feedAuditLog.filter((r) => r.status === 'failed').length;

  return {
    status: 'synced',
    timestamp: nowIso,
    durationMs: Date.now() - startTime,
    totalSourcesPolled: LIVE_NEWS_RSS_FEEDS.length,
    successfulFeeds,
    failedFeeds,
    totalArticlesIngested: newsItems.length,
    totalFactChecksIngested: factChecks.length,
    multiOutletClustersIdentified: clusters.length,
    polarizationIndex,
    polarizationByCategory,
    sourceBalance,
    clusters,
    factChecks,
    claims,
    scorecards,
    spinCases,
    kafkaMessages,
    dlqRecords,
    graphNodes,
    graphEdges,
    feedAuditLog,
  };
}

export async function runLiveVeritasSync(options?: {
  forceRefresh?: boolean;
  maxCacheAgeMs?: number;
}): Promise<VeritasSyncPayload> {
  const forceRefresh = Boolean(options?.forceRefresh);
  const maxCacheAgeMs = options?.maxCacheAgeMs ?? 180_000;

  if (!forceRefresh && cachedSync && Date.now() - cachedSync.cachedAt < maxCacheAgeMs) {
    return cachedSync.payload;
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = fetchAndBuildSyncPayload()
    .then((payload) => {
      cachedSync = { payload, cachedAt: Date.now() };
      return payload;
    })
    .finally(() => {
      inFlightSync = null;
    });

  return inFlightSync;
}
