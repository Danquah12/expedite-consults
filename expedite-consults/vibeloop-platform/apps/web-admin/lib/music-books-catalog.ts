// Expanded Music Genres, Full-Length Audio Streams, Audiobook Categories & 64+ Curated Books Catalog

export interface MusicGenreSpec {
  id: string;
  label: string;
  queries: string[]; // Multi-artist seeds fanned out in parallel for 60-90+ tracks per genre
}

export interface AudiobookGenreSpec {
  id: string;
  label: string;
  queries: string[];
}

export interface BookCategorySpec {
  id: string;
  label: string;
  openLibraryQuery: string;
}

export interface CuratedTrackItem {
  id: string;
  title: string;
  artist: string;
  album?: string;
  artwork: string;
  previewUrl: string;
  badge?: string;
}

export interface CuratedBookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  year?: string;
  cover: string;
  summary: string;
  chapters?: string[];
  readUrl?: string;
}

export const EXPANDED_MUSIC_GENRES: MusicGenreSpec[] = [
  {
    id: 'afrobeats',
    label: '🔥 Afrobeats & Highlife',
    queries: [
      'Burna Boy Wizkid Afrobeats',
      'Davido Rema Ayra Starr',
      'Asake Tems CKay Omah Lay',
      'Black Sherif King Promise Sarkodie Stonebwoy',
    ],
  },
  {
    id: 'amapiano',
    label: '🥁 Amapiano & Afro-House',
    queries: [
      'Tyla Water Amapiano',
      'Kabza De Small DJ Maphorisa',
      'Uncle Waffles Musa Keys Focalistic',
      'Black Coffee Afro House',
    ],
  },
  {
    id: 'global_hits',
    label: '🌍 Global Top Hits',
    queries: [
      'Bruno Mars Lady Gaga Die With A Smile',
      'Sabrina Carpenter Billie Eilish',
      'The Weeknd Dua Lipa Taylor Swift',
      'Rihanna Ed Sheeran Post Malone',
    ],
  },
  {
    id: 'rnb_soul',
    label: '🎤 R&B & Neo-Soul',
    queries: [
      'SZA Usher Alicia Keys',
      'Chris Brown Summer Walker',
      'Daniel Caesar Giveon H.E.R.',
      'Beyonce Frank Ocean Khalid',
    ],
  },
  {
    id: 'gospel',
    label: '🙌 Gospel & Praise',
    queries: [
      'Maverick City Music Kirk Franklin',
      'CeCe Winans Tasha Cobbs Elevation Worship',
      'Sinach Nathaniel Bassey Mercy Chinwo',
      'Joe Mettle Diana Hamilton Moses Bliss',
    ],
  },
  {
    id: 'hiphop',
    label: '🎧 Hip-Hop & Rap',
    queries: [
      'Kendrick Lamar Drake',
      'J. Cole Future Travis Scott',
      'Central Cee Stormzy Dave',
      '21 Savage Metro Boomin Nas',
    ],
  },
  {
    id: 'reggae',
    label: '🌴 Reggae & Dancehall',
    queries: [
      'Bob Marley & The Wailers',
      'Chronixx Koffee Protoje',
      'Buju Banton Beres Hammond Damian Marley',
      'Sean Paul Shenseea Popcaan Vybz Kartel',
    ],
  },
  {
    id: 'latin',
    label: '💃 Latin, Reggaeton & Salsa',
    queries: [
      'Bad Bunny Karol G',
      'Shakira Rauw Alejandro Feid',
      'Marc Anthony Romeo Santos Bachata',
      'Peso Pluma J Balvin Maluma',
    ],
  },
  {
    id: 'jazz',
    label: '🎷 Jazz, Blues & Lounge',
    queries: [
      'Miles Davis John Coltrane Jazz',
      'Norah Jones Gregory Porter Diana Krall',
      'Nina Simone Ella Fitzgerald Louis Armstrong',
      'Sade Smooth Jazz George Benson',
    ],
  },
  {
    id: 'classic_soul',
    label: '✨ Classic Soul, Motown & 80s/90s',
    queries: [
      'Stevie Wonder Marvin Gaye Motown',
      'Michael Jackson Whitney Houston',
      'Aretha Franklin Earth Wind & Fire Lionel Richie',
      'Prince Luther Vandross Boyz II Men',
    ],
  },
  {
    id: 'lofi_focus',
    label: '🎹 Lo-Fi, Piano & Deep Focus',
    queries: [
      'Ludovico Einaudi Solo Piano',
      'Yiruma River Flows In You Piano',
      'Lofi Chill Beats Study Instrumental',
      'Max Richter Nils Frahm Ólafur Arnalds',
    ],
  },
  {
    id: 'electronic',
    label: '⚡ Electronic, Dance & House',
    queries: [
      'Calvin Harris David Guetta Avicii',
      'Fred again Disclosure Kaytranada',
      'Daft Punk Rufus Du Sol',
      'Tiesto Swedish House Mafia Kygo',
    ],
  },
  {
    id: 'country',
    label: '🤠 Country & Folk',
    queries: [
      'Shaboozey Chris Stapleton',
      'Luke Combs Morgan Wallen Zach Bryan',
      'Dolly Parton Johnny Cash Kacey Musgraves',
    ],
  },
  {
    id: 'rock',
    label: '🎸 Rock & Alternative',
    queries: [
      'Coldplay Imagine Dragons OneRepublic',
      'Queen Fleetwood Mac Linkin Park',
      'Tame Impala Arctic Monkeys U2',
    ],
  },
  {
    id: 'kpop',
    label: '🌟 K-Pop & Global Pop',
    queries: [
      'BTS Jungkook Jimin',
      'BLACKPINK Rosé Lisa',
      'NewJeans Stray Kids SEVENTEEN TWICE',
    ],
  },
  {
    id: 'classical',
    label: '🎻 Classical & Film Scores',
    queries: [
      'Hans Zimmer Film Orchestra',
      'Yo-Yo Ma Vivaldi Four Seasons',
      'Mozart Beethoven Chopin Symphony',
    ],
  },
  {
    id: 'workout',
    label: '💪 Workout & High Energy',
    queries: [
      'Eminem Till I Collapse Workout',
      'Kanye West Stronger Power',
      'Dua Lipa Megan Thee Stallion Doja Cat',
    ],
  },
  {
    id: 'acoustic',
    label: '🌙 Acoustic & Unplugged',
    queries: [
      'Tracy Chapman John Mayer Acoustic',
      'Hozier Vance Joy Passenger',
      'Ed Sheeran Jack Johnson Jason Mraz',
    ],
  },
];

// Full-length multi-minute playable tracks so users also have uninterrupted 5-8 minute full streams right at the top
export const FULL_LENGTH_FEATURED_TRACKS: CuratedTrackItem[] = [
  {
    id: 'vl-full-01',
    title: 'Midnight Horizon (Full 6-Min Studio Mix)',
    artist: 'VibeLoop Studio Ensemble',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    badge: 'FULL TRACK',
  },
  {
    id: 'vl-full-02',
    title: 'Golden Coast Groove (Full Instrumental)',
    artist: 'Accra & Lagos Collective',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    badge: 'FULL TRACK',
  },
  {
    id: 'vl-full-03',
    title: 'Neon Skyline Drive (Full Synthwave Mix)',
    artist: 'Noctis Sound Lab',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    badge: 'FULL TRACK',
  },
  {
    id: 'vl-full-04',
    title: 'Deep Focus Electric Lounge (Full Session)',
    artist: 'Sphera Lounge Trio',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1507838153414-b4b713384a76?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3',
    badge: 'FULL TRACK',
  },
  {
    id: 'vl-full-05',
    title: 'Velvet Sunrise Acoustic Pulse (Full Track)',
    artist: 'Kofi & The Studio Strings',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3',
    badge: 'FULL TRACK',
  },
  {
    id: 'vl-full-06',
    title: 'Starlight Lounge Odyssey (Full 7-Min Mix)',
    artist: 'VibeLoop Live Sessions',
    album: 'Full-Length Sessions',
    artwork: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&q=80',
    previewUrl: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3',
    badge: 'FULL TRACK',
  },
];

export const EXPANDED_AUDIOBOOK_GENRES: AudiobookGenreSpec[] = [
  {
    id: 'bestsellers',
    label: '🏆 Bestsellers & Mindset',
    queries: [
      'Atomic Habits James Clear',
      'Psychology of Money Deep Work',
      '7 Habits Highly Effective People',
      'Think and Grow Rich Napoleon Hill',
    ],
  },
  {
    id: 'business',
    label: '💼 Business, Wealth & Startup',
    queries: [
      'Zero to One Good to Great Business',
      'Rich Dad Investing Financial Freedom',
      'Shoe Dog Phil Knight Leadership',
      'Alex Hormozi Marketing Sales Entrepreneurship',
    ],
  },
  {
    id: 'biography',
    label: '📜 Biographies & Memoirs',
    queries: [
      'Nelson Mandela Barack Obama Memoir',
      'Walter Isaacson Steve Jobs Einstein Leonardo',
      'Becoming Michelle Obama Viola Davis',
      'Autobiography Leadership History Biography',
    ],
  },
  {
    id: 'psychology',
    label: '🧠 Psychology & Peak Focus',
    queries: [
      'Thinking Fast and Slow Daniel Kahneman',
      'Robert Greene Mastery Laws of Power',
      'Malcolm Gladwell Outliers Blink',
      'Mindset Angela Duckworth Grit',
    ],
  },
  {
    id: 'mystery',
    label: '🕵️ Mystery, Crime & Thrillers',
    queries: [
      'Agatha Christie Sherlock Holmes Mystery',
      'John Grisham Lee Child Thriller',
      'David Baldacci Harlan Coben Detective',
    ],
  },
  {
    id: 'scifi',
    label: '🚀 Sci-Fi & Epic Fantasy',
    queries: [
      'Dune Frank Herbert Project Hail Mary',
      'Brandon Sanderson Lord of the Rings',
      'Isaac Asimov Foundation Science Fiction',
    ],
  },
  {
    id: 'african_global',
    label: '🌍 African & Global Voices',
    queries: [
      'Chinua Achebe Chimamanda Ngozi Adichie',
      'Trevor Noah Born a Crime',
      'Wole Soyinka Ngugi wa Thiongo Kwame Nkrumah',
    ],
  },
  {
    id: 'spirituality',
    label: '✨ Wisdom, Faith & Peace',
    queries: [
      'CS Lewis Mere Christianity Purpose Driven',
      'Marcus Aurelius Meditations Stoicism',
      'Paulo Coelho The Alchemist Eckhart Tolle',
    ],
  },
  {
    id: 'health',
    label: '🌱 Longevity, Health & Nutrition',
    queries: [
      'Outlive Peter Attia Why We Sleep',
      'Breath James Nestor Nutrition Wellness',
      'Andrew Huberman Brain Health Fitness',
    ],
  },
  {
    id: 'classics_audio',
    label: '🏛️ Timeless Literary Classics',
    queries: [
      'Jane Austen Pride and Prejudice',
      'Count of Monte Cristo Great Gatsby',
      'Charles Dickens Leo Tolstoy Dostoevsky',
    ],
  },
];

export const BOOK_CATEGORIES: BookCategorySpec[] = [
  { id: 'all', label: '✨ All Featured (64+)', openLibraryQuery: 'classic bestseller philosophy business' },
  { id: 'wealth', label: '💰 Wealth & Business', openLibraryQuery: 'entrepreneurship investing finance wealth strategy' },
  { id: 'mindset', label: '🧠 Mindset & Philosophy', openLibraryQuery: 'stoicism psychology habits self improvement wisdom' },
  { id: 'african', label: '🌍 African & Diaspora', openLibraryQuery: 'african literature ghana nigeria kenya diaspora history' },
  { id: 'mystery', label: '🕵️ Mystery & Thriller', openLibraryQuery: 'sherlock holmes agatha christie mystery detective thriller' },
  { id: 'scifi', label: '🚀 Sci-Fi & Adventure', openLibraryQuery: 'science fiction jules verne hg wells space adventure' },
  { id: 'classics', label: '❤️ World Fiction Classics', openLibraryQuery: 'classic literature novel jane austen dickens dumas' },
  { id: 'history', label: '🏛️ History & Biographies', openLibraryQuery: 'world history biography leadership civilization' },
  { id: 'science', label: '🔬 Science, AI & Tech', openLibraryQuery: 'science physics computing innovation astronomy' },
  { id: 'poetry', label: '📜 Poetry & Spiritual Wisdom', openLibraryQuery: 'poetry spiritual wisdom proverbs psalms rumi' },
  { id: 'lifestyle', label: '🍽️ Culinary, Art & Wellness', openLibraryQuery: 'cooking culinary nutrition wellness design art' },
];

export const CURATED_BOOKS_LIBRARY: CuratedBookItem[] = [
  // ── WEALTH & BUSINESS ──
  {
    id: 'bk-w1',
    title: 'Think and Grow Rich',
    author: 'Napoleon Hill',
    category: 'wealth',
    year: '1937',
    cover: 'https://covers.openlibrary.org/b/id/10521270-L.jpg',
    summary:
      'Compiled from twenty years of studying over 500 self-made leaders, Napoleon Hill distills achievement into thirteen actionable principles: definite purpose, specialized knowledge, organized planning, persistence, and the Mastermind alliance.',
    chapters: [
      '1. Desire: Turning a wish into a definite chief aim backed by a clear plan and deadline.',
      '2. Autosuggestion & Specialized Knowledge: Directing daily focus toward practical value creation.',
      '3. The Mastermind Principle: Coordinating two or more minds in harmony toward a shared goal.',
    ],
    readUrl: 'https://openlibrary.org/works/OL892605W',
  },
  {
    id: 'bk-w2',
    title: 'The Richest Man in Babylon',
    author: 'George S. Clason',
    category: 'wealth',
    year: '1926',
    cover: 'https://covers.openlibrary.org/b/id/10590366-L.jpg',
    summary:
      'Through vivid parables set in ancient Babylon, Arkad shares the Seven Cures for a Lean Purse: pay yourself at least one-tenth first, control expenditures, make your gold multiply, guard principal from loss, and increase your ability to earn.',
    chapters: [
      'Cure 1: Start thy purse to fattening — save at least 10% of everything you earn.',
      'Cure 2 & 3: Budget desires vs. necessities and put every coin to work compounding.',
      'Cure 4–7: Guard capital with wise counsel and invest continually in your own craft.',
    ],
    readUrl: 'https://openlibrary.org/works/OL1968466W',
  },
  {
    id: 'bk-w3',
    title: 'The Science of Getting Rich',
    author: 'Wallace D. Wattles',
    category: 'wealth',
    year: '1910',
    cover: 'https://covers.openlibrary.org/b/id/8245224-L.jpg',
    summary:
      'A foundational guide to creative rather than purely competitive wealth building — focusing on delivering more in use-value than you take in cash-value through disciplined thought and efficient daily action.',
    chapters: [
      '1. Creative vs. Competitive Mind: Creating new value expands opportunity for everyone.',
      '2. Gratitude & Clear Vision: Keeping mental focus steady on the product you are building.',
      '3. Efficient Action Today: Completing every present task with excellence.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/59844',
  },
  {
    id: 'bk-w4',
    title: 'Acres of Diamonds',
    author: 'Russell H. Conwell',
    category: 'wealth',
    year: '1890',
    cover: 'https://covers.openlibrary.org/b/id/8231438-L.jpg',
    summary:
      'Delivered over 6,000 times around the world, Conwell’s famous lecture teaches entrepreneurs to recognize overlooked needs right in their own community before chasing distant pastures.',
    chapters: [
      '1. Opportunity Under Your Feet: Solving real problems for people right around you.',
      '2. Know Local Demand First: Observing what neighbors need most every single day.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/368',
  },
  {
    id: 'bk-w5',
    title: 'The Art of Money Getting',
    author: 'P. T. Barnum',
    category: 'wealth',
    year: '1880',
    cover: 'https://covers.openlibrary.org/b/id/12547191-L.jpg',
    summary:
      'Twenty timeless rules for honest commerce: choose the right vocation, avoid unproductive debt, persevere through early setbacks, advertise boldly with real quality, and guard personal integrity.',
    chapters: [
      'Rule 1–5: Pick the right vocation, stay out of bad debt, and persevere relentlessly.',
      'Rule 6–15: Deliver genuine quality, advertise creatively, and treat customers fairly.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/8581',
  },
  {
    id: 'bk-w6',
    title: 'My Life and Work',
    author: 'Henry Ford',
    category: 'wealth',
    year: '1922',
    cover: 'https://covers.openlibrary.org/b/id/8285461-L.jpg',
    summary:
      'First-hand operational blueprint on continuous process improvement, waste elimination, fair wages, lowering prices by scaling engineering quality, and putting service ahead of speculation.',
    chapters: [
      '1. Service Before Profit: Build the best product at the lowest cost and profit follows.',
      '2. Simplifying Production: Removing friction from every step of manufacturing.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/7213',
  },
  {
    id: 'bk-w7',
    title: 'The Wealth of Nations (Selected Books)',
    author: 'Adam Smith',
    category: 'wealth',
    year: '1776',
    cover: 'https://covers.openlibrary.org/b/id/10393218-L.jpg',
    summary:
      'The landmark work of modern economics examining division of labor, specialization, market exchange, productive capital, and how open trade raises living standards.',
    readUrl: 'https://www.gutenberg.org/ebooks/3300',
  },
  {
    id: 'bk-w8',
    title: 'Self-Help: Character, Conduct & Perseverance',
    author: 'Samuel Smiles',
    category: 'wealth',
    year: '1859',
    cover: 'https://covers.openlibrary.org/b/id/8094462-L.jpg',
    summary:
      'Real-world biographies of inventors, artisans, engineers, and founders who rose from humble workshops through patient craftsmanship, energy, and financial prudence.',
    readUrl: 'https://www.gutenberg.org/ebooks/935',
  },

  // ── MINDSET, STOICISM & PHILOSOPHY ──
  {
    id: 'bk-m1',
    title: 'Meditations',
    author: 'Marcus Aurelius',
    category: 'mindset',
    year: '180 AD',
    cover: 'https://covers.openlibrary.org/b/id/8796678-L.jpg',
    summary:
      'Private journals of the Roman Emperor reminding himself each morning to stay calm under pressure, focus strictly on what lies within his own actions, forgive quickly, and serve the common good.',
    chapters: [
      'Book II: Begin the morning by preparing calmly for impatience and ingratitude.',
      'Book IV: The impediment to action advances action — what stands in the way becomes the way.',
      'Book VIII: Anchor happiness in clear judgment and purposeful work right now.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/2680',
  },
  {
    id: 'bk-m2',
    title: 'The Art of War',
    author: 'Sun Tzu',
    category: 'mindset',
    year: '5th c. BC',
    cover: 'https://covers.openlibrary.org/b/id/8231990-L.jpg',
    summary:
      'Thirteen concise chapters on preparation, strategic positioning, timing, morale, intelligence, and winning decisive outcomes without wasteful conflict.',
    chapters: [
      '1. Laying Plans: Assess terrain, leadership, discipline, and preparation before moving.',
      '3. Attack by Stratagem: Supreme excellence is succeeding without destructive attrition.',
      '6. Weak Points & Strong: Move where competition is unprepared and stay adaptable like water.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/132',
  },
  {
    id: 'bk-m3',
    title: 'As a Man Thinketh',
    author: 'James Allen',
    category: 'mindset',
    year: '1903',
    cover: 'https://covers.openlibrary.org/b/id/8239252-L.jpg',
    summary:
      'A crisp philosophical jewel exploring how habitual thoughts shape character, health, purpose, and outward circumstances just as a gardener cultivates a plot of land.',
    chapters: [
      '1. Thought & Character: Mind is the master-weaver of inner character and outer habit.',
      '2. Serenity: Calmness of mind is one of the finest jewels of wisdom.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/4507',
  },
  {
    id: 'bk-m4',
    title: 'Letters from a Stoic (Moral Letters to Lucilius)',
    author: 'Seneca',
    category: 'mindset',
    year: '65 AD',
    cover: 'https://covers.openlibrary.org/b/id/10539604-L.jpg',
    summary:
      'Warm, practical letters on guarding your time, overcoming anxiety about the future, choosing wise friendships, and living deliberately.',
    readUrl: 'https://openlibrary.org/works/OL1106875W',
  },
  {
    id: 'bk-m5',
    title: 'The Enchiridion (Handbook of Life)',
    author: 'Epictetus',
    category: 'mindset',
    year: '125 AD',
    cover: 'https://covers.openlibrary.org/b/id/8228718-L.jpg',
    summary:
      'Fifty-three razor-sharp rules for inner freedom: separate things in your control (opinions, choices, effort) from things outside your control (reputation, weather, external outcomes).',
    readUrl: 'https://www.gutenberg.org/ebooks/45109',
  },
  {
    id: 'bk-m6',
    title: 'Self-Reliance & Essays',
    author: 'Ralph Waldo Emerson',
    category: 'mindset',
    year: '1841',
    cover: 'https://covers.openlibrary.org/b/id/8242310-L.jpg',
    summary:
      'Bold essays calling creatives and thinkers to trust their authentic convictions, reject hollow imitation, and build original work.',
    readUrl: 'https://www.gutenberg.org/ebooks/16643',
  },
  {
    id: 'bk-m7',
    title: 'Walden, or Life in the Woods',
    author: 'Henry David Thoreau',
    category: 'mindset',
    year: '1854',
    cover: 'https://covers.openlibrary.org/b/id/8236922-L.jpg',
    summary:
      'Reflections on simplicity, intentional living, creative solitude, and stripping away distractions to discover what truly matters.',
    readUrl: 'https://www.gutenberg.org/ebooks/205',
  },
  {
    id: 'bk-m8',
    title: 'Nicomachean Ethics',
    author: 'Aristotle',
    category: 'mindset',
    year: '340 BC',
    cover: 'https://covers.openlibrary.org/b/id/8234267-L.jpg',
    summary:
      'Aristotle’s classic inquiry into human flourishing (eudaimonia), courage, temperance, justice, practical wisdom, and true friendship.',
    readUrl: 'https://www.gutenberg.org/ebooks/8438',
  },

  // ── AFRICAN & DIASPORA LITERATURE & HISTORY ──
  {
    id: 'bk-a1',
    title: 'The Souls of Black Folk',
    author: 'W. E. B. Du Bois',
    category: 'african',
    year: '1903',
    cover: 'https://covers.openlibrary.org/b/id/8235297-L.jpg',
    summary:
      'Landmark work of sociology, history, musicology, and literature examining education, heritage, sorrow songs, and cultural leadership.',
    chapters: [
      '1. Of Our Spiritual Strivings: Dignity, dual heritage, and intellectual freedom.',
      '14. The Sorrow Songs: How spiritual music carried resilience across generations.',
    ],
    readUrl: 'https://www.gutenberg.org/ebooks/408',
  },
  {
    id: 'bk-a2',
    title: 'Up from Slavery',
    author: 'Booker T. Washington',
    category: 'african',
    year: '1901',
    cover: 'https://covers.openlibrary.org/b/id/8231541-L.jpg',
    summary:
      'Inspiring autobiography recounting how Washington walked hundreds of miles for an education and built Tuskegee Institute from the ground up with student craftsmanship and community enterprise.',
    readUrl: 'https://www.gutenberg.org/ebooks/2376',
  },
  {
    id: 'bk-a3',
    title: 'Ethiopia Unbound: Studies in Race Emancipation',
    author: 'J. E. Casely Hayford',
    category: 'african',
    year: '1911',
    cover: 'https://covers.openlibrary.org/b/id/6979861-L.jpg',
    summary:
      'Pioneering Gold Coast (Ghanaian) philosophical novel celebrating African universities, indigenous languages, legal scholarship, and cultural self-confidence.',
    readUrl: 'https://openlibrary.org/works/OL1869191W',
  },
  {
    id: 'bk-a4',
    title: 'Narrative of the Life of Frederick Douglass',
    author: 'Frederick Douglass',
    category: 'african',
    year: '1845',
    cover: 'https://covers.openlibrary.org/b/id/8236888-L.jpg',
    summary:
      'Masterpiece of courage and literacy showing how learning to read and speak unlocked personal freedom and galvanized a global human-rights movement.',
    readUrl: 'https://www.gutenberg.org/ebooks/23',
  },
  {
    id: 'bk-a5',
    title: 'The Interesting Narrative of Olaudah Equiano',
    author: 'Olaudah Equiano',
    category: 'african',
    year: '1789',
    cover: 'https://covers.openlibrary.org/b/id/8237945-L.jpg',
    summary:
      'First-hand 18th-century memoir describing West African village life, maritime voyages across four continents, entrepreneurship, and the abolition campaign.',
    readUrl: 'https://www.gutenberg.org/ebooks/15399',
  },
  {
    id: 'bk-a6',
    title: 'West African Folk-Tales',
    author: 'W. H. Barker & Cecilia Sinclair',
    category: 'african',
    year: '1917',
    cover: 'https://covers.openlibrary.org/b/id/8226510-L.jpg',
    summary:
      'Thirty-six classic Anansi the Spider and Gold Coast wisdom tales celebrating wit, humility, community cooperation, and storytelling.',
    readUrl: 'https://www.gutenberg.org/ebooks/3833',
  },
  {
    id: 'bk-a7',
    title: 'Poems on Various Subjects',
    author: 'Phillis Wheatley',
    category: 'african',
    year: '1773',
    cover: 'https://covers.openlibrary.org/b/id/8239912-L.jpg',
    summary:
      'Historic lyrical collection blending classical elegy, faith, imagination, and poetic artistry.',
    readUrl: 'https://www.gutenberg.org/ebooks/409',
  },

  // ── MYSTERY, DETECTIVE & THRILLER ──
  {
    id: 'bk-d1',
    title: 'The Adventures of Sherlock Holmes',
    author: 'Arthur Conan Doyle',
    category: 'mystery',
    year: '1892',
    cover: 'https://covers.openlibrary.org/b/id/8235116-L.jpg',
    summary:
      'Twelve unforgettable Baker Street cases — including "A Scandal in Bohemia" and "The Red-Headed League" — showcasing razor-sharp observation and deduction.',
    readUrl: 'https://www.gutenberg.org/ebooks/1661',
  },
  {
    id: 'bk-d2',
    title: 'The Hound of the Baskervilles',
    author: 'Arthur Conan Doyle',
    category: 'mystery',
    year: '1902',
    cover: 'https://covers.openlibrary.org/b/id/8231836-L.jpg',
    summary:
      'Holmes and Dr. Watson investigate an ancient family legend across the fog-shrouded moorlands of Devonshire.',
    readUrl: 'https://www.gutenberg.org/ebooks/2852',
  },
  {
    id: 'bk-d3',
    title: 'The Mysterious Affair at Styles',
    author: 'Agatha Christie',
    category: 'mystery',
    year: '1920',
    cover: 'https://covers.openlibrary.org/b/id/8237011-L.jpg',
    summary:
      'Hercule Poirot’s brilliant debut mystery, applying meticulous psychology ("little grey cells") to an English country-house puzzle.',
    readUrl: 'https://www.gutenberg.org/ebooks/863',
  },
  {
    id: 'bk-d4',
    title: 'The Secret Adversary',
    author: 'Agatha Christie',
    category: 'mystery',
    year: '1922',
    cover: 'https://covers.openlibrary.org/b/id/8238451-L.jpg',
    summary:
      'Young adventurers Tommy and Tuppence launch a bold search for missing treaties and an elusive criminal mastermind across London.',
    readUrl: 'https://www.gutenberg.org/ebooks/1155',
  },
  {
    id: 'bk-d5',
    title: 'Arsène Lupin, Gentleman-Burglar',
    author: 'Maurice Leblanc',
    category: 'mystery',
    year: '1907',
    cover: 'https://covers.openlibrary.org/b/id/10602412-L.jpg',
    summary:
      'Stylish French caper stories that inspired Netflix’s hit series *Lupin*, packed with clever disguises, locked-room puzzles, and wit.',
    readUrl: 'https://www.gutenberg.org/ebooks/6133',
  },
  {
    id: 'bk-d6',
    title: 'The Thirty-Nine Steps',
    author: 'John Buchan',
    category: 'mystery',
    year: '1915',
    cover: 'https://covers.openlibrary.org/b/id/8232541-L.jpg',
    summary:
      'Fast-paced espionage thriller following Richard Hannay across the Scottish Highlands as he races to decode a spy ring’s notebook.',
    readUrl: 'https://www.gutenberg.org/ebooks/558',
  },
  {
    id: 'bk-d7',
    title: 'The Innocence of Father Brown',
    author: 'G. K. Chesterton',
    category: 'mystery',
    year: '1911',
    cover: 'https://covers.openlibrary.org/b/id/8234822-L.jpg',
    summary:
      'Twelve ingenious mysteries solved not only by physical clues, but by deep empathy into human nature.',
    readUrl: 'https://www.gutenberg.org/ebooks/204',
  },

  // ── SCI-FI, ADVENTURE & FANTASY ──
  {
    id: 'bk-s1',
    title: 'Twenty Thousand Leagues Under the Seas',
    author: 'Jules Verne',
    category: 'scifi',
    year: '1870',
    cover: 'https://covers.openlibrary.org/b/id/8231964-L.jpg',
    summary:
      'Aboard Captain Nemo’s electric submarine *Nautilus*, Professor Aronnax explores coral forests, sunken Atlantis, and Polar icebergs.',
    readUrl: 'https://www.gutenberg.org/ebooks/164',
  },
  {
    id: 'bk-s2',
    title: 'Around the World in Eighty Days',
    author: 'Jules Verne',
    category: 'scifi',
    year: '1872',
    cover: 'https://covers.openlibrary.org/b/id/8235149-L.jpg',
    summary:
      'Phileas Fogg and Passepartout race steamships, railways, and storms from London to Suez, Bombay, Hong Kong, Yokohama, and New York.',
    readUrl: 'https://www.gutenberg.org/ebooks/103',
  },
  {
    id: 'bk-s3',
    title: 'The Time Machine',
    author: 'H. G. Wells',
    category: 'scifi',
    year: '1895',
    cover: 'https://covers.openlibrary.org/b/id/8231922-L.jpg',
    summary:
      'The visionary novella that popularized time travel,launching a Victorian inventor to the year 802,701 AD.',
    readUrl: 'https://www.gutenberg.org/ebooks/35',
  },
  {
    id: 'bk-s4',
    title: 'The War of the Worlds',
    author: 'H. G. Wells',
    category: 'scifi',
    year: '1898',
    cover: 'https://covers.openlibrary.org/b/id/8235089-L.jpg',
    summary:
      'Thrilling chronicle of Martian cylinders landing outside London and humanity’s struggle for survival.',
    readUrl: 'https://www.gutenberg.org/ebooks/36',
  },
  {
    id: 'bk-s5',
    title: 'Frankenstein; or, The Modern Prometheus',
    author: 'Mary Shelley',
    category: 'scifi',
    year: '1818',
    cover: 'https://covers.openlibrary.org/b/id/12648655-L.jpg',
    summary:
      'The foundational novel of science fiction exploring ambition, scientific responsibility, creation, and empathy.',
    readUrl: 'https://www.gutenberg.org/ebooks/84',
  },
  {
    id: 'bk-s6',
    title: 'Treasure Island',
    author: 'Robert Louis Stevenson',
    category: 'scifi',
    year: '1883',
    cover: 'https://covers.openlibrary.org/b/id/8232028-L.jpg',
    summary:
      'Young Jim Hawkins discovers a sea chest map and sails aboard the *Hispaniola* alongside the unforgettable Long John Silver.',
    readUrl: 'https://www.gutenberg.org/ebooks/120',
  },
  {
    id: 'bk-s7',
    title: 'Journey to the Center of the Earth',
    author: 'Jules Verne',
    category: 'scifi',
    year: '1864',
    cover: 'https://covers.openlibrary.org/b/id/8234150-L.jpg',
    summary:
      'Professor Lidenbrock decodes a runic cipher leading down an Icelandic volcano into a vast subterranean ocean.',
    readUrl: 'https://www.gutenberg.org/ebooks/18857',
  },

  // ── WORLD FICTION CLASSICS & ROMANCE ──
  {
    id: 'bk-c1',
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    category: 'classics',
    year: '1813',
    cover: 'https://covers.openlibrary.org/b/id/12645114-L.jpg',
    summary:
      'Sparkling wit and emotional growth unfold as Elizabeth Bennet and Mr. Darcy look past first impressions.',
    readUrl: 'https://www.gutenberg.org/ebooks/1342',
  },
  {
    id: 'bk-c2',
    title: 'The Count of Monte Cristo',
    author: 'Alexandre Dumas',
    category: 'classics',
    year: '1844',
    cover: 'https://covers.openlibrary.org/b/id/8231942-L.jpg',
    summary:
      'Wrongfully imprisoned sailor Edmond Dantès escapes Château d’If, uncovers a hidden fortune, and orchestrates an epic saga of justice and redemption.',
    readUrl: 'https://www.gutenberg.org/ebooks/1184',
  },
  {
    id: 'bk-c3',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    category: 'classics',
    year: '1925',
    cover: 'https://covers.openlibrary.org/b/id/10482564-L.jpg',
    summary:
      'Luminous Jazz Age portrait of Jay Gatsby, ambition, reinvention, and the green light across Long Island Sound.',
    readUrl: 'https://www.gutenberg.org/ebooks/64317',
  },
  {
    id: 'bk-c4',
    title: 'Jane Eyre',
    author: 'Charlotte Brontë',
    category: 'classics',
    year: '1847',
    cover: 'https://covers.openlibrary.org/b/id/8235128-L.jpg',
    summary:
      'A fiercely independent heroine forges her own moral compass from Lowood School to Thornfield Hall.',
    readUrl: 'https://www.gutenberg.org/ebooks/1260',
  },
  {
    id: 'bk-c5',
    title: 'Great Expectations',
    author: 'Charles Dickens',
    category: 'classics',
    year: '1861',
    cover: 'https://covers.openlibrary.org/b/id/8231870-L.jpg',
    summary:
      'Orphan Pip rises from a village forge to London society, discovering that loyalty and kindness outshine status.',
    readUrl: 'https://www.gutenberg.org/ebooks/1400',
  },
  {
    id: 'bk-c6',
    title: 'Les Misérables',
    author: 'Victor Hugo',
    category: 'classics',
    year: '1862',
    cover: 'https://covers.openlibrary.org/b/id/8232091-L.jpg',
    summary:
      'Sweeping French epic of Jean Valjean, grace, mercy, sacrifice, and human dignity.',
    readUrl: 'https://www.gutenberg.org/ebooks/135',
  },
  {
    id: 'bk-c7',
    title: 'Little Women',
    author: 'Louisa May Alcott',
    category: 'classics',
    year: '1868',
    cover: 'https://covers.openlibrary.org/b/id/8231910-L.jpg',
    summary:
      'Beloved story of sisters Meg, Jo, Beth, and Amy pursuing creative dreams, family warmth, and independence.',
    readUrl: 'https://www.gutenberg.org/ebooks/514',
  },
  {
    id: 'bk-c8',
    title: 'Don Quixote',
    author: 'Miguel de Cervantes',
    category: 'classics',
    year: '1605',
    cover: 'https://covers.openlibrary.org/b/id/8231854-L.jpg',
    summary:
      'Warmhearted, hilarious adventures of Don Quixote and Sancho Panza riding across La Mancha in pursuit of chivalry.',
    readUrl: 'https://www.gutenberg.org/ebooks/996',
  },
  {
    id: 'bk-c9',
    title: 'The Odyssey',
    author: 'Homer',
    category: 'classics',
    year: '8th c. BC',
    cover: 'https://covers.openlibrary.org/b/id/8231956-L.jpg',
    summary:
      'Odysseus’s ten-year voyage home to Ithaca across uncharted seas, islands, and trials of ingenuity.',
    readUrl: 'https://www.gutenberg.org/ebooks/1727',
  },

  // ── HISTORY, LEADERSHIP & BIOGRAPHIES ──
  {
    id: 'bk-h1',
    title: 'The Autobiography of Benjamin Franklin',
    author: 'Benjamin Franklin',
    category: 'history',
    year: '1791',
    cover: 'https://covers.openlibrary.org/b/id/8231466-L.jpg',
    summary:
      'Witty, practical memoir of a printer’s apprentice who became a scientist, diplomat, civic builder, and lifelong learner via his daily 13-virtue chart.',
    readUrl: 'https://www.gutenberg.org/ebooks/20203',
  },
  {
    id: 'bk-h2',
    title: 'Plutarch’s Lives of Noble Leaders',
    author: 'Plutarch',
    category: 'history',
    year: '100 AD',
    cover: 'https://covers.openlibrary.org/b/id/8234112-L.jpg',
    summary:
      'Character studies of statesmen, orators, and builders examining how temperament and integrity shape history.',
    readUrl: 'https://www.gutenberg.org/ebooks/674',
  },
  {
    id: 'bk-h3',
    title: 'The Histories',
    author: 'Herodotus',
    category: 'history',
    year: '430 BC',
    cover: 'https://covers.openlibrary.org/b/id/8233902-L.jpg',
    summary:
      'Vivid ancient travelogues across Egypt, Nubia, Persia, Babylon, and Greece preserving the wonders and customs of the ancient world.',
    readUrl: 'https://www.gutenberg.org/ebooks/2707',
  },
  {
    id: 'bk-h4',
    title: 'Personal Memoirs of U. S. Grant',
    author: 'Ulysses S. Grant',
    category: 'history',
    year: '1885',
    cover: 'https://covers.openlibrary.org/b/id/8236110-L.jpg',
    summary:
      'Praised by Mark Twain as one of the clearest leadership memoirs ever written — direct, humble, and decisive under pressure.',
    readUrl: 'https://www.gutenberg.org/ebooks/4367',
  },
  {
    id: 'bk-h5',
    title: 'A Short History of the World',
    author: 'H. G. Wells',
    category: 'history',
    year: '1922',
    cover: 'https://covers.openlibrary.org/b/id/8237502-L.jpg',
    summary:
      'Panoramic single-volume sweep from cosmic origins and ancient river valleys to modern science and global interconnection.',
    readUrl: 'https://www.gutenberg.org/ebooks/35461',
  },

  // ── SCIENCE, AI, MATH & INNOVATION ──
  {
    id: 'bk-t1',
    title: 'Relativity: The Special and General Theory',
    author: 'Albert Einstein',
    category: 'science',
    year: '1916',
    cover: 'https://covers.openlibrary.org/b/id/8235022-L.jpg',
    summary:
      'Written by Einstein himself for curious general readers — using moving trains, lightning flashes, and elevators to explain space, time, and gravity.',
    readUrl: 'https://www.gutenberg.org/ebooks/5001',
  },
  {
    id: 'bk-t2',
    title: 'The Chemical History of a Candle',
    author: 'Michael Faraday',
    category: 'science',
    year: '1861',
    cover: 'https://covers.openlibrary.org/b/id/8236419-L.jpg',
    summary:
      'Six famous Royal Institution Christmas lectures turning a single burning candle into a gateway to physics, chemistry, and the atmosphere.',
    readUrl: 'https://www.gutenberg.org/ebooks/14474',
  },
  {
    id: 'bk-t3',
    title: 'On the Origin of Species',
    author: 'Charles Darwin',
    category: 'science',
    year: '1859',
    cover: 'https://covers.openlibrary.org/b/id/8231982-L.jpg',
    summary:
      'Carefully observed natural history from the *Beagle* expedition illuminating adaptation and biodiversity across Earth’s ecosystems.',
    readUrl: 'https://www.gutenberg.org/ebooks/1228',
  },
  {
    id: 'bk-t4',
    title: 'My Inventions: The Autobiography of Nikola Tesla',
    author: 'Nikola Tesla',
    category: 'science',
    year: '1919',
    cover: 'https://covers.openlibrary.org/b/id/10514488-L.jpg',
    summary:
      'Tesla’s own account of visualizing rotating magnetic fields, alternating-current power, wireless transmission, and creative invention.',
    readUrl: 'https://openlibrary.org/works/OL1893282W',
  },
  {
    id: 'bk-t5',
    title: 'Flatland: A Romance of Many Dimensions',
    author: 'Edwin A. Abbott',
    category: 'science',
    year: '1884',
    cover: 'https://covers.openlibrary.org/b/id/8232145-L.jpg',
    summary:
      'Delightful mathematical fable about a two-dimensional Square visited by a three-dimensional Sphere, stretching imagination into higher dimensions.',
    readUrl: 'https://www.gutenberg.org/ebooks/201',
  },

  // ── POETRY & SPIRITUAL WISDOM ──
  {
    id: 'bk-p1',
    title: 'The Prophet',
    author: 'Kahlil Gibran',
    category: 'poetry',
    year: '1923',
    cover: 'https://covers.openlibrary.org/b/id/12628844-L.jpg',
    summary:
      'Twenty-six luminous poetic essays on love, marriage, children, work, joy and sorrow, friendship, teaching, and time.',
    readUrl: 'https://www.gutenberg.org/ebooks/58585',
  },
  {
    id: 'bk-p2',
    title: 'Gitanjali (Song Offerings)',
    author: 'Rabindranath Tagore',
    category: 'poetry',
    year: '1912',
    cover: 'https://covers.openlibrary.org/b/id/8234689-L.jpg',
    summary:
      'Nobel Prize–winning collection of serene, uplifting prose poems celebrating light, gratitude, creation, and inner stillness.',
    readUrl: 'https://www.gutenberg.org/ebooks/7164',
  },
  {
    id: 'bk-p3',
    title: 'Leaves of Grass',
    author: 'Walt Whitman',
    category: 'poetry',
    year: '1855',
    cover: 'https://covers.openlibrary.org/b/id/8231904-L.jpg',
    summary:
      'Expansive, joyful verse celebrating everyday craftspeople, nature, democracy, and the boundless energy of life.',
    readUrl: 'https://www.gutenberg.org/ebooks/1322',
  },
  {
    id: 'bk-p4',
    title: 'Poems by Emily Dickinson',
    author: 'Emily Dickinson',
    category: 'poetry',
    year: '1890',
    cover: 'https://covers.openlibrary.org/b/id/8232064-L.jpg',
    summary:
      'Crystal-compressed lyrics on hope ("the thing with feathers"), nature, wonder, and eternity.',
    readUrl: 'https://www.gutenberg.org/ebooks/12242',
  },
  {
    id: 'bk-p5',
    title: 'Complete Sonnets & Selected Works',
    author: 'William Shakespeare',
    category: 'poetry',
    year: '1609',
    cover: 'https://covers.openlibrary.org/b/id/8231975-L.jpg',
    summary:
      'All 154 immortal sonnets exploring devotion, time, beauty, friendship, and the enduring power of verse.',
    readUrl: 'https://www.gutenberg.org/ebooks/1041',
  },

  // ── CULINARY, ART, DESIGN & WELLNESS ──
  {
    id: 'bk-l1',
    title: 'The Notebooks of Leonardo da Vinci',
    author: 'Leonardo da Vinci',
    category: 'lifestyle',
    year: '1519',
    cover: 'https://covers.openlibrary.org/b/id/8235312-L.jpg',
    summary:
      'Fascinating observations on painting, light and shadow, anatomy, flight, architecture, water, and relentless curiosity.',
    readUrl: 'https://www.gutenberg.org/ebooks/5000',
  },
  {
    id: 'bk-l2',
    title: 'The Book of Tea',
    author: 'Kakuzō Okakura',
    category: 'lifestyle',
    year: '1906',
    cover: 'https://covers.openlibrary.org/b/id/8234510-L.jpg',
    summary:
      'Graceful meditation on hospitality, architecture, ceramics, flower arrangement, and finding calm beauty in daily rituals.',
    readUrl: 'https://www.gutenberg.org/ebooks/769',
  },
  {
    id: 'bk-l3',
    title: 'A Guide to Modern Cookery',
    author: 'Auguste Escoffier',
    category: 'lifestyle',
    year: '1907',
    cover: 'https://covers.openlibrary.org/b/id/8238190-L.jpg',
    summary:
      'Classic culinary reference on stocks, sauces, roasting, seasonal produce, and kitchen brigade organization.',
    readUrl: 'https://www.gutenberg.org/ebooks/63399',
  },
  {
    id: 'bk-l4',
    title: 'How to Live on 24 Hours a Day',
    author: 'Arnold Bennett',
    category: 'lifestyle',
    year: '1910',
    cover: 'https://covers.openlibrary.org/b/id/8233201-L.jpg',
    summary:
      'Warm, witty guide to reclaiming mornings and evenings for reading, music, health, and creative growth without burnout.',
    readUrl: 'https://www.gutenberg.org/ebooks/2274',
  },
];
