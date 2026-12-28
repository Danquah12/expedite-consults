export interface RSSSourceConfig {
  id: string;
  name: string;
  domain: string;
  biasCategory: 'Left' | 'Lean_Left' | 'Center' | 'Lean_Right' | 'Right';
  rssUrl: string;
  category: 'Politics' | 'General' | 'FactCheck' | 'Government';
}

export const LIVE_NEWS_RSS_FEEDS: RSSSourceConfig[] = [
  // ── Center / Nonpartisan Wires & Standards (5 feeds) ──
  {
    id: 'rss-reuters',
    name: 'Reuters',
    domain: 'reuters.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:reuters.com+when:24h&hl=en-US&gl=US&ceid=US:en',
    category: 'General',
  },
  {
    id: 'rss-ap',
    name: 'Associated Press',
    domain: 'apnews.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:apnews.com+when:24h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-bbc',
    name: 'BBC News',
    domain: 'bbc.com',
    biasCategory: 'Center',
    rssUrl: 'https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml',
    category: 'Politics',
  },
  {
    id: 'rss-pbs',
    name: 'PBS NewsHour',
    domain: 'pbs.org',
    biasCategory: 'Center',
    rssUrl: 'https://www.pbs.org/newshour/feeds/rss/politics',
    category: 'Politics',
  },
  {
    id: 'rss-politico',
    name: 'Politico',
    domain: 'politico.com',
    biasCategory: 'Center',
    rssUrl: 'https://rss.politico.com/politics-news.xml',
    category: 'Politics',
  },

  // ── Left & Lean-Left Outlets (5 feeds: 2 Lean-Left, 3 Left) ──
  {
    id: 'rss-npr',
    name: 'NPR Politics',
    domain: 'npr.org',
    biasCategory: 'Lean_Left',
    rssUrl: 'https://feeds.npr.org/1014/rss.xml',
    category: 'Politics',
  },
  {
    id: 'rss-nyt',
    name: 'The New York Times',
    domain: 'nytimes.com',
    biasCategory: 'Lean_Left',
    rssUrl: 'https://rss.nytimes.com/services/xml/rss/nyt/Politics.xml',
    category: 'Politics',
  },
  {
    id: 'rss-cnn',
    name: 'CNN Politics',
    domain: 'cnn.com',
    biasCategory: 'Left',
    rssUrl: 'https://news.google.com/rss/search?q=site:cnn.com+politics+when:48h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-msnow',
    name: 'MS NOW (MSNBC)',
    domain: 'ms.now',
    biasCategory: 'Left',
    rssUrl: 'https://news.google.com/rss/search?q=site:ms.now+when:48h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-vox',
    name: 'Vox',
    domain: 'vox.com',
    biasCategory: 'Left',
    rssUrl: 'https://news.google.com/rss/search?q=site:vox.com+when:7d&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },

  // ── Right & Lean-Right Outlets (5 feeds: 3 Lean-Right, 2 Right) ──
  {
    id: 'rss-wsj',
    name: 'The Wall Street Journal',
    domain: 'wsj.com',
    biasCategory: 'Lean_Right',
    rssUrl: 'https://news.google.com/rss/search?q=site:wsj.com+US+politics+when:72h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-dispatch',
    name: 'The Dispatch',
    domain: 'thedispatch.com',
    biasCategory: 'Lean_Right',
    rssUrl: 'https://news.google.com/rss/search?q=site:thedispatch.com+when:7d&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-washexaminer',
    name: 'Washington Examiner',
    domain: 'washingtonexaminer.com',
    biasCategory: 'Lean_Right',
    rssUrl: 'https://news.google.com/rss/search?q=site:washingtonexaminer.com+when:48h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-fox',
    name: 'Fox News Politics',
    domain: 'foxnews.com',
    biasCategory: 'Right',
    rssUrl: 'https://moxie.foxnews.com/google-publisher/politics.xml',
    category: 'Politics',
  },
  {
    id: 'rss-natreview',
    name: 'National Review',
    domain: 'nationalreview.com',
    biasCategory: 'Right',
    rssUrl: 'https://www.nationalreview.com/feed/',
    category: 'Politics',
  },

  // ── Independent Fact-Checkers (6 feeds: cross-party & public-interest) ──
  {
    id: 'rss-politifact',
    name: 'PolitiFact',
    domain: 'politifact.com',
    biasCategory: 'Center',
    rssUrl: 'https://www.politifact.com/rss/factchecks/',
    category: 'FactCheck',
  },
  {
    id: 'rss-factcheck',
    name: 'FactCheck.org',
    domain: 'factcheck.org',
    biasCategory: 'Center',
    rssUrl: 'https://www.factcheck.org/feed/',
    category: 'FactCheck',
  },
  {
    id: 'rss-ap-factcheck',
    name: 'AP Fact Check',
    domain: 'apnews.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:apnews.com+intitle:%22FACT+FOCUS%22+when:45d&hl=en-US&gl=US&ceid=US:en',
    category: 'FactCheck',
  },
  {
    id: 'rss-leadstories',
    name: 'Lead Stories',
    domain: 'leadstories.com',
    biasCategory: 'Center',
    rssUrl: 'https://leadstories.com/atom.xml',
    category: 'FactCheck',
  },
  {
    id: 'rss-snopes',
    name: 'Snopes',
    domain: 'snopes.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:snopes.com/fact-check+when:45d&hl=en-US&gl=US&ceid=US:en',
    category: 'FactCheck',
  },
  {
    id: 'rss-reuters-fc',
    name: 'Reuters Fact Check',
    domain: 'reuters.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:reuters.com/fact-check+when:45d&hl=en-US&gl=US&ceid=US:en',
    category: 'FactCheck',
  },
];
