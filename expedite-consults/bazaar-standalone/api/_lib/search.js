// Shared Amazon/eBay-Grade Tokenized, Synonym-Aware & Typo-Tolerant Search Engine for Bazaar

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'for', 'with', 'and', 'or', 'of', 'in', 'to', 'on', 'by', 'at', 'from', 'best'
]);

const SYNONYM_CLUSTERS = [
  ['headphones', 'earbuds', 'earphones', 'headset', 'audio', 'earpiece', 'airpods'],
  ['speaker', 'soundbar', 'subwoofer', 'bluetooth', 'audio'],
  ['laptop', 'macbook', 'notebook', 'computer', 'hub', 'dock', 'docking', 'stand', 'sleeve'],
  ['keyboard', 'keycap', 'mechanical', 'keypad', 'switch'],
  ['mouse', 'mice', 'trackpad', 'mousepad', 'deskmat'],
  ['phone', 'iphone', 'smartphone', 'mobile', 'magsafe', 'case'],
  ['charger', 'charging', 'powerbank', 'power', 'battery', 'gan', 'adapter', 'cable', 'usbc', 'cord'],
  ['jacket', 'coat', 'parka', 'hoodie', 'fleece', 'outerwear', 'vest', 'sweater', 'pullover'],
  ['shirt', 'tee', 'tshirt', 'top', 'polo', 'blouse'],
  ['hat', 'cap', 'beanie', 'sunhat', 'Fedora'],
  ['bag', 'backpack', 'tote', 'pack', 'duffel', 'wallet', 'pouch', 'sling', 'luggage'],
  ['blanket', 'throw', 'bedding', 'sheet', 'sheets', 'pillow', 'pillowcase', 'towel', 'linen', 'comforter'],
  ['candle', 'scent', 'scented', 'fragrance', 'diffuser', 'perfume', 'cologne', 'aroma'],
  ['coffee', 'tea', 'espresso', 'matcha', 'mug', 'tumbler', 'bottle', 'cup', 'drinkware', 'thermos'],
  ['skincare', 'serum', 'moisturizer', 'cleanser', 'cream', 'lotion', 'mask', 'oil', 'balm', 'toner'],
  ['makeup', 'lipstick', 'gloss', 'blush', 'mascara', 'cosmetic', 'cosmetics', 'eyeshadow'],
  ['car', 'auto', 'automotive', 'detailing', 'wash', 'wax', 'polish', 'mount', 'garage', 'ceramic'],
  ['christmas', 'holiday', 'xmas', 'tree', 'wreath', 'ornament', 'garland', 'light', 'lights', 'festive'],
  ['book', 'novel', 'ebook', 'paperback', 'hardcover', 'cookbook', 'graphic', 'comic', 'read'],
  ['spice', 'spices', 'seasoning', 'sauce', 'snack', 'snacks', 'honey', 'chocolate', 'pantry', 'food'],
  ['supplement', 'vitamin', 'herbal', 'wellness', 'botanical', 'organic', 'ayurvedic', 'adaptogen'],
  ['gaming', 'gamer', 'esports', 'controller', 'rgb', 'console', 'arcade']
];

const SYNONYM_MAP = new Map();
for (const cluster of SYNONYM_CLUSTERS) {
  const stemmed = cluster.map(w => stemToken(w.toLowerCase()));
  for (const w of stemmed) {
    if (!SYNONYM_MAP.has(w)) SYNONYM_MAP.set(w, new Set());
    const set = SYNONYM_MAP.get(w);
    for (const other of stemmed) {
      if (other !== w) set.add(other);
    }
  }
}

function stemToken(tok) {
  if (!tok || tok.length <= 2) return tok;
  if (tok.endsWith('ies') && tok.length > 4) return tok.slice(0, -3) + 'y';
  if (/(?:shes|ches|xes|zes|sses)$/.test(tok) && tok.length > 4) return tok.slice(0, -2);
  if (tok.endsWith('s') && !tok.endsWith('ss') && tok.length > 3) return tok.slice(0, -1);
  return tok;
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]+/g, ' ')
    .split(/\s+/)
    .map(t => t.replace(/^[-.]+|[-.]+$/g, ''))
    .filter(Boolean);
}

function parseQuery(rawQuery) {
  const clean = String(rawQuery || '').trim().toLowerCase();
  const rawTokens = tokenize(clean);
  const nonStop = rawTokens.filter(t => !STOP_WORDS.has(t));
  const tokens = nonStop.length ? nonStop : rawTokens;
  const stemmed = [];
  const seen = new Set();
  for (const t of tokens) {
    const st = stemToken(t);
    if (!seen.has(st)) {
      seen.add(st);
      stemmed.push({ raw: t, stem: st, syns: Array.from(SYNONYM_MAP.get(st) || []) });
    }
  }
  return { phrase: clean, tokens: stemmed };
}

function isOneEditAway(a, b) {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la < 5 || lb < 5) return false;
  let i = 0, j = 0, edits = 0;
  while (i < la && j < lb) {
    if (a[i] === b[j]) {
      i++; j++;
    } else {
      edits++;
      if (edits > 1) return false;
      if (la > lb) i++;
      else if (lb > la) j++;
      else { i++; j++; }
    }
  }
  if (i < la || j < lb) edits++;
  return edits <= 1;
}

function scoreProduct(p, parsed) {
  if (!p || !parsed.tokens.length) return 1;
  const nameLower = String(p.name || '').toLowerCase();
  const metaLower = [
    p.category, p.subcat, p.brand, p.sku, p.supplier,
    Array.isArray(p.season_tags) ? p.season_tags.join(' ') : '',
    Array.isArray(p.sub_tags) ? p.sub_tags.join(' ') : ''
  ].filter(Boolean).join(' ').toLowerCase();
  const descLower = String(p.description || '').toLowerCase();

  const nameWords = tokenize(nameLower);
  const nameWordStems = nameWords.map(stemToken);
  const metaWordStems = tokenize(metaLower).map(stemToken);

  let score = 0;
  let directHits = 0;
  let titleHits = 0;
  let anyHits = 0;

  if (parsed.phrase.length >= 2 && nameLower.includes(parsed.phrase)) {
    score += 120;
    if (nameLower.startsWith(parsed.phrase)) score += 40;
  }

  for (const tok of parsed.tokens) {
    let hitPrimary = false;
    let hitAny = false;

    const exactWordInTitle = nameWords.includes(tok.raw) || nameWordStems.includes(tok.stem);
    const subInTitle = !exactWordInTitle && (nameLower.includes(tok.raw) || nameLower.includes(tok.stem));
    const typoInTitle = !exactWordInTitle && !subInTitle && tok.raw.length >= 5
      && (nameWords.some(w => isOneEditAway(tok.raw, w)) || nameWordStems.some(w => isOneEditAway(tok.stem, w)));

    if (exactWordInTitle) {
      score += 28;
      hitPrimary = true;
      hitAny = true;
      titleHits++;
    } else if (subInTitle || typoInTitle) {
      score += typoInTitle ? 14 : 18;
      hitPrimary = true;
      hitAny = true;
      titleHits++;
    }

    if (metaWordStems.includes(tok.stem) || metaLower.includes(tok.raw) || metaLower.includes(tok.stem)) {
      score += 14;
      hitPrimary = true;
      hitAny = true;
    }

    if (descLower.includes(tok.raw) || descLower.includes(tok.stem)) {
      score += 7;
      hitPrimary = true;
      hitAny = true;
    }

    if (hitPrimary) directHits++;

    if (!hitPrimary && tok.syns.length) {
      const synTitleHit = tok.syns.some(s => nameWordStems.includes(s) || nameLower.includes(s));
      const synMetaHit = tok.syns.some(s => metaWordStems.includes(s) || metaLower.includes(s));
      const synDescHit = !synTitleHit && !synMetaHit && tok.syns.some(s => descLower.includes(s));
      if (synTitleHit) { score += 12; hitAny = true; }
      else if (synMetaHit) { score += 7; hitAny = true; }
      else if (synDescHit) { score += 4; hitAny = true; }
    }

    if (hitAny) anyHits++;
  }

  if (titleHits === parsed.tokens.length && parsed.tokens.length > 0) {
    score += 65;
  }

  const n = parsed.tokens.length;
  if (n === 1) {
    if (score < 4 || anyHits === 0) return 0;
    return score;
  }

  const needed = Math.ceil(n * 0.6);
  if (anyHits === n || (directHits >= needed && score >= 22)) {
    return score;
  }
  return 0;
}

function filterAndRankProducts(pool, rawQuery, sortParam) {
  if (!Array.isArray(pool) || !rawQuery || !String(rawQuery).trim()) return pool;
  const parsed = parseQuery(rawQuery);
  if (!parsed.tokens.length) return pool;

  const scored = [];
  for (const p of pool) {
    const s = scoreProduct(p, parsed);
    if (s > 0) scored.push({ p, s });
  }

  const sortLower = String(sortParam || '').trim().toLowerCase();
  const isExplicitSort = ['price:asc', 'price:desc', 'discount:desc', 'name:asc', 'name:desc', 'id:desc'].includes(sortLower);

  if (!isExplicitSort) {
    scored.sort((a, b) => b.s - a.s);
  }
  return scored.map(x => ({ ...x.p, _searchScore: x.s }));
}

module.exports = {
  filterAndRankProducts,
  parseQuery,
  scoreProduct,
  stemToken
};
