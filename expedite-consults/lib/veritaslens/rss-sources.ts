export interface RSSSourceConfig {
  id: string;
  name: string;
  domain: string;
  biasCategory: 'Left' | 'Lean_Left' | 'Center' | 'Lean_Right' | 'Right';
  rssUrl: string;
  category: 'Politics' | 'General' | 'FactCheck' | 'Government';
}

export const LIVE_NEWS_RSS_FEEDS: RSSSourceConfig[] = [
  // ── Neutral Wires & Global Standards ──
  {
    id: 'rss-reuters',
    name: 'Reuters',
    domain: 'reuters.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:reuters.com+when:24h&hl=en-US&gl=US&ceid=US:en',
    category: 'General',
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
  {
    id: 'rss-wsj',
    name: 'The Wall Street Journal',
    domain: 'wsj.com',
    biasCategory: 'Center',
    rssUrl: 'https://news.google.com/rss/search?q=site:wsj.com+US+politics+when:72h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },
  {
    id: 'rss-ap',
    name: 'Associated Press',
    domain: 'apnews.com',
    biasCategory: 'Lean_Left',
    rssUrl: 'https://news.google.com/rss/search?q=site:apnews.com+when:24h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },

  // ── Center-Left & Left Outlets ──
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

  // ── Right Outlets ──
  {
    id: 'rss-fox',
    name: 'Fox News Politics',
    domain: 'foxnews.com',
    biasCategory: 'Right',
    rssUrl: 'https://moxie.foxnews.com/google-publisher/politics.xml',
    category: 'Politics',
  },
  {
    id: 'rss-dailywire',
    name: 'The Daily Wire',
    domain: 'dailywire.com',
    biasCategory: 'Right',
    rssUrl: 'https://www.dailywire.com/feeds/rss.xml',
    category: 'Politics',
  },
  {
    id: 'rss-newsmax',
    name: 'Newsmax Politics',
    domain: 'newsmax.com',
    biasCategory: 'Right',
    rssUrl: 'https://news.google.com/rss/search?q=site:newsmax.com+when:48h&hl=en-US&gl=US&ceid=US:en',
    category: 'Politics',
  },

  // ── Published Independent Fact-Checkers ──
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
];
