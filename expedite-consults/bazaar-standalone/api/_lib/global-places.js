// Worldwide Geo-Resolver, 36-Country City Hubs, & Multi-Vertical Local Discovery Engine
// Covers Restaurants / Bazaar Eat, Global Roots Markets, VitalRoot Wellness Shops, & Bazaar Dept Pickup Hubs
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

globalThis._bzrGlobalPlaceCache = globalThis._bzrGlobalPlaceCache || new Map();
globalThis._bzrGlobalOsmCache = globalThis._bzrGlobalOsmCache || new Map();
globalThis._bzrLocalLocMem = globalThis._bzrLocalLocMem || [];

const PLACE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const OSM_CACHE_TTL_MS = 30 * 60 * 1000;
const OSM_UA = 'BazaarGlobal/1.0 (+https://bazaar-standalone.vercel.app)';

const RAW_HUB_LIST = [
  // North America (3)
  {
    code: 'US', name: 'United States', region: 'NA', currency: 'USD', symbol: '$', useMiles: true,
    primaryCity: 'Laurel / Washington DC', lat: 39.0993, lng: -76.8483, postalSample: '20707',
    deptStore: { name: 'Bazaar Dept — Mid-Atlantic Flagship (Laurel, MD)', address: '14700 Baltimore Ave, Laurel, MD 20707, USA', hours: 'Mon–Sun 9:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Washington DC Metro Pantry Hub', address: '15101 Baltimore Ave, Laurel, MD 20707, USA' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Brevard Botanical Apothecary Hub', address: '204 E Main St, Brevard, NC 28712, USA' },
    cities: [
      { q: '20707', label: '20707 · Laurel / DC', lat: 39.0993, lng: -76.8483 },
      { q: '10001', label: '10001 · New York', lat: 40.7506, lng: -73.9971 },
      { q: '30345', label: '30345 · Atlanta', lat: 33.8548, lng: -84.2836 },
      { q: '77036', label: '77036 · Houston', lat: 29.7016, lng: -95.5422 },
      { q: '60611', label: '60611 · Chicago', lat: 41.8948, lng: -87.6213 },
      { q: '90015', label: '90015 · Los Angeles', lat: 34.0396, lng: -118.2661 }
    ]
  },
  {
    code: 'CA', name: 'Canada', region: 'NA', currency: 'CAD', symbol: 'CA$', useMiles: false,
    primaryCity: 'Toronto', lat: 43.6532, lng: -79.3832, postalSample: 'M5V 2T6',
    deptStore: { name: 'Bazaar Dept — Toronto Eaton Centre Hub', address: '220 Yonge St, Toronto, ON M5B 2H1, Canada', hours: 'Mon–Sun 10:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Kensington International Market Hub', address: '214 Augusta Ave, Toronto, ON M5T 2L6, Canada' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Toronto Wellness Dispensary', address: '340 Queen St W, Toronto, ON M5V 2A2, Canada' },
    cities: [
      { q: 'Toronto', label: 'Toronto', lat: 43.6532, lng: -79.3832 },
      { q: 'Montreal', label: 'Montreal', lat: 45.5017, lng: -73.5673 },
      { q: 'Vancouver', label: 'Vancouver', lat: 49.2827, lng: -123.1207 },
      { q: 'Calgary', label: 'Calgary', lat: 51.0447, lng: -114.0719 },
      { q: 'Ottawa', label: 'Ottawa', lat: 45.4215, lng: -75.6972 }
    ]
  },
  {
    code: 'MX', name: 'Mexico', region: 'NA', currency: 'MXN', symbol: 'MX$', useMiles: false,
    primaryCity: 'Mexico City', lat: 19.4326, lng: -99.1332, postalSample: '06600',
    deptStore: { name: 'Bazaar Dept — CDMX Polanco Hub', address: 'Av. Pdte. Masaryk 111, Polanco, 11560 Ciudad de México, Mexico', hours: 'Mon–Sun 10:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Roma Norte Pantry Hub', address: 'Calle Colima 161, Roma Nte., 06700 Ciudad de México, Mexico' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Condesa Botanical Collective', address: 'Av. Tamaulipas 84, Hipódromo Condesa, 06100 CDMX, Mexico' },
    cities: [
      { q: 'Mexico City', label: 'Ciudad de México', lat: 19.4326, lng: -99.1332 },
      { q: 'Guadalajara', label: 'Guadalajara', lat: 20.6597, lng: -103.3496 },
      { q: 'Monterrey', label: 'Monterrey', lat: 25.6866, lng: -100.3161 },
      { q: 'Cancun', label: 'Cancún', lat: 21.1619, lng: -86.8515 },
      { q: 'Puebla', label: 'Puebla', lat: 19.0414, lng: -98.2063 }
    ]
  },

  // Europe (12)
  {
    code: 'GB', name: 'United Kingdom', region: 'EU', currency: 'GBP', symbol: '£', useMiles: true,
    primaryCity: 'London', lat: 51.5072, lng: -0.1276, postalSample: 'W1D 1BS',
    deptStore: { name: 'Bazaar Dept — London Oxford Street Hub', address: '318 Oxford St, London W1C 1HF, United Kingdom', hours: 'Mon–Sat 9:30 AM – 9:00 PM, Sun 11:30 AM – 6:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Brixton Afro-Caribbean & World Pantry', address: '48 Atlantic Rd, Brixton, London SW9 8JA, UK' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Soho Herbal & Honey Apothecary', address: '72 Berwick St, Soho, London W1F 8TE, UK' },
    cities: [
      { q: 'London', label: 'London', lat: 51.5072, lng: -0.1276 },
      { q: 'Manchester', label: 'Manchester', lat: 53.4808, lng: -2.2426 },
      { q: 'Birmingham', label: 'Birmingham', lat: 52.4862, lng: -1.8904 },
      { q: 'Edinburgh', label: 'Edinburgh', lat: 55.9533, lng: -3.1883 },
      { q: 'Bristol', label: 'Bristol', lat: 51.4545, lng: -2.5879 }
    ]
  },
  {
    code: 'FR', name: 'France', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Paris', lat: 48.8566, lng: 2.3522, postalSample: '75009',
    deptStore: { name: 'Bazaar Dept — Paris Haussmann Hub', address: '42 Boulevard Haussmann, 75009 Paris, France', hours: 'Mon–Sat 10:00 AM – 8:30 PM, Sun 11:00 AM – 7:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Paris Château Rouge World Market', address: '45 Rue Poulet, 75018 Paris, France' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Le Marais Herboristerie', address: '18 Rue des Archives, 75004 Paris, France' },
    cities: [
      { q: 'Paris', label: 'Paris · 75001', lat: 48.8566, lng: 2.3522 },
      { q: 'Lyon', label: 'Lyon', lat: 45.7640, lng: 4.8357 },
      { q: 'Marseille', label: 'Marseille', lat: 43.2965, lng: 5.3698 },
      { q: 'Toulouse', label: 'Toulouse', lat: 43.6047, lng: 1.4442 },
      { q: 'Nice', label: 'Nice', lat: 43.7102, lng: 7.2620 }
    ]
  },
  {
    code: 'DE', name: 'Germany', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Berlin', lat: 52.5200, lng: 13.4050, postalSample: '10117',
    deptStore: { name: 'Bazaar Dept — Berlin Mitte Flagship', address: 'Friedrichstraße 180, 10117 Berlin, Germany', hours: 'Mon–Sat 10:00 AM – 8:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Kreuzberg World Food Hall', address: 'Oranienstraße 48, 10969 Berlin, Germany' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Charlottenburg Naturhaus', address: 'Kantstraße 92, 10627 Berlin, Germany' },
    cities: [
      { q: 'Berlin', label: 'Berlin', lat: 52.5200, lng: 13.4050 },
      { q: 'Munich', label: 'München', lat: 48.1351, lng: 11.5820 },
      { q: 'Hamburg', label: 'Hamburg', lat: 53.5511, lng: 9.9937 },
      { q: 'Frankfurt', label: 'Frankfurt', lat: 50.1109, lng: 8.6821 },
      { q: 'Cologne', label: 'Köln', lat: 50.9375, lng: 6.9603 }
    ]
  },
  {
    code: 'ES', name: 'Spain', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Madrid', lat: 40.4168, lng: -3.7038, postalSample: '28013',
    deptStore: { name: 'Bazaar Dept — Madrid Gran Vía Hub', address: 'Gran Vía 38, 28013 Madrid, Spain', hours: 'Mon–Sun 10:00 AM – 9:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Lavapiés Mercado Internacional', address: 'Calle de Embajadores 41, 28012 Madrid, Spain' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Salamanca Herbolario', address: 'Calle de Goya 62, 28009 Madrid, Spain' },
    cities: [
      { q: 'Madrid', label: 'Madrid', lat: 40.4168, lng: -3.7038 },
      { q: 'Barcelona', label: 'Barcelona', lat: 41.3874, lng: 2.1686 },
      { q: 'Valencia', label: 'Valencia', lat: 39.4699, lng: -0.3763 },
      { q: 'Seville', label: 'Sevilla', lat: 37.3891, lng: -5.9845 }
    ]
  },
  {
    code: 'IT', name: 'Italy', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Milan', lat: 45.4642, lng: 9.1900, postalSample: '20121',
    deptStore: { name: 'Bazaar Dept — Milano Duomo Hub', address: 'Corso Vittorio Emanuele II 24, 20122 Milano MI, Italy', hours: 'Mon–Sun 10:00 AM – 8:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Porta Venezia Mercato', address: 'Via Lazzaro Palazzi 14, 20124 Milano MI, Italy' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Brera Erboristeria', address: 'Via Solferino 18, 20121 Milano MI, Italy' },
    cities: [
      { q: 'Milan', label: 'Milano', lat: 45.4642, lng: 9.1900 },
      { q: 'Rome', label: 'Roma', lat: 41.9028, lng: 12.4964 },
      { q: 'Florence', label: 'Firenze', lat: 43.7696, lng: 11.2558 },
      { q: 'Naples', label: 'Napoli', lat: 40.8518, lng: 14.2681 }
    ]
  },
  {
    code: 'PT', name: 'Portugal', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Lisbon', lat: 38.7223, lng: -9.1393, postalSample: '1200-109',
    deptStore: { name: 'Bazaar Dept — Lisboa Chiado Hub', address: 'Rua Garrett 80, 1200-204 Lisboa, Portugal', hours: 'Mon–Sun 10:00 AM – 8:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Martim Moniz World Grocer', address: 'Rua da Palma 180, 1100-394 Lisboa, Portugal' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Príncipe Real Ervanária', address: 'Rua Dom Pedro V 62, 1250-094 Lisboa, Portugal' },
    cities: [
      { q: 'Lisbon', label: 'Lisboa', lat: 38.7223, lng: -9.1393 },
      { q: 'Porto', label: 'Porto', lat: 41.1579, lng: -8.6291 },
      { q: 'Faro', label: 'Faro', lat: 37.0194, lng: -7.9304 },
      { q: 'Coimbra', label: 'Coimbra', lat: 40.2033, lng: -8.4103 }
    ]
  },
  {
    code: 'NL', name: 'Netherlands', region: 'EU', currency: 'EUR', symbol: '€', useMiles: false,
    primaryCity: 'Amsterdam', lat: 52.3676, lng: 4.9041, postalSample: '1012 JS',
    deptStore: { name: 'Bazaar Dept — Amsterdam Dam Hub', address: 'Dam 1, 1012 JS Amsterdam, Netherlands', hours: 'Mon–Sun 10:00 AM – 8:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Bijlmer & Kinkerstraat World Market', address: 'Kinkerstraat 142, 1053 EG Amsterdam, Netherlands' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Jordaan Natural Health', address: 'Elandsgracht 65, 1016 TN Amsterdam, Netherlands' },
    cities: [
      { q: 'Amsterdam', label: 'Amsterdam', lat: 52.3676, lng: 4.9041 },
      { q: 'Rotterdam', label: 'Rotterdam', lat: 51.9244, lng: 4.4777 },
      { q: 'Utrecht', label: 'Utrecht', lat: 52.0907, lng: 5.1214 },
      { q: 'The Hague', label: 'Den Haag', lat: 52.0705, lng: 4.3007 }
    ]
  },
  {
    code: 'PL', name: 'Poland', region: 'EU', currency: 'PLN', symbol: 'zł', useMiles: false,
    primaryCity: 'Warsaw', lat: 52.2297, lng: 21.0122, postalSample: '00-001',
    deptStore: { name: 'Bazaar Dept — Warszawa Centrum Hub', address: 'ul. Marszałkowska 104, 00-017 Warszawa, Poland', hours: 'Mon–Sat 9:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Hala Koszyki World Pantry', address: 'ul. Koszykowa 63, 00-667 Warszawa, Poland' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Mokotów Zielarnia', address: 'ul. Puławska 48, 02-559 Warszawa, Poland' },
    cities: [
      { q: 'Warsaw', label: 'Warszawa', lat: 52.2297, lng: 21.0122 },
      { q: 'Krakow', label: 'Kraków', lat: 50.0647, lng: 19.9450 },
      { q: 'Gdansk', label: 'Gdańsk', lat: 54.3520, lng: 18.6466 },
      { q: 'Wroclaw', label: 'Wrocław', lat: 51.1079, lng: 17.0385 }
    ]
  },
  {
    code: 'SE', name: 'Sweden', region: 'EU', currency: 'SEK', symbol: 'kr', useMiles: false,
    primaryCity: 'Stockholm', lat: 59.3293, lng: 18.0686, postalSample: '111 22',
    deptStore: { name: 'Bazaar Dept — Stockholm Norrmalm Hub', address: 'Hamngatan 18, 111 47 Stockholm, Sweden', hours: 'Mon–Fri 10:00 AM – 7:00 PM, Sat–Sun 10:00 AM – 6:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Södermalm World Grocer', address: 'Götgatan 62, 118 26 Stockholm, Sweden' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Östermalm Hälsokost', address: 'Nybrogatan 28, 114 39 Stockholm, Sweden' },
    cities: [
      { q: 'Stockholm', label: 'Stockholm', lat: 59.3293, lng: 18.0686 },
      { q: 'Gothenburg', label: 'Göteborg', lat: 57.7089, lng: 11.9746 },
      { q: 'Malmo', label: 'Malmö', lat: 55.6050, lng: 13.0038 }
    ]
  },
  {
    code: 'TR', name: 'Turkey', region: 'EU', currency: 'TRY', symbol: '₺', useMiles: false,
    primaryCity: 'Istanbul', lat: 41.0082, lng: 28.9784, postalSample: '34433',
    deptStore: { name: 'Bazaar Dept — Istanbul Nişantaşı Hub', address: 'Abdi İpekçi Cd. No:32, Şişli 34367 İstanbul, Turkey', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Eminönü Spice & Pantry Hub', address: 'Rüstem Paşa, Mısır Çarşısı No:14, 34116 Fatih/İstanbul, Turkey' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Kadıköy Aktar & Herbal House', address: 'Bahariye Cd. No:45, 34714 Kadıköy/İstanbul, Turkey' },
    cities: [
      { q: 'Istanbul', label: 'İstanbul', lat: 41.0082, lng: 28.9784 },
      { q: 'Ankara', label: 'Ankara', lat: 39.9334, lng: 32.8597 },
      { q: 'Izmir', label: 'İzmir', lat: 38.4237, lng: 27.1428 },
      { q: 'Antalya', label: 'Antalya', lat: 36.8969, lng: 30.7133 }
    ]
  },
  {
    code: 'CH', name: 'Switzerland', region: 'EU', currency: 'CHF', symbol: 'CHF ', useMiles: false,
    primaryCity: 'Zurich', lat: 47.3769, lng: 8.5417, postalSample: '8001',
    deptStore: { name: 'Bazaar Dept — Zürich Bahnhofstrasse Hub', address: 'Bahnhofstrasse 52, 8001 Zürich, Switzerland', hours: 'Mon–Sat 9:00 AM – 8:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Langstrasse International Foods', address: 'Langstrasse 98, 8004 Zürich, Switzerland' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Seefeld Alpine Wellness', address: 'Seefeldstrasse 74, 8008 Zürich, Switzerland' },
    cities: [
      { q: 'Zurich', label: 'Zürich', lat: 47.3769, lng: 8.5417 },
      { q: 'Geneva', label: 'Genève', lat: 46.2044, lng: 6.1432 },
      { q: 'Basel', label: 'Basel', lat: 47.5596, lng: 7.5886 }
    ]
  },
  {
    code: 'RU', name: 'Russia', region: 'EU', currency: 'RUB', symbol: '₽', useMiles: false,
    primaryCity: 'Moscow', lat: 55.7558, lng: 37.6173, postalSample: '101000',
    deptStore: { name: 'Bazaar Dept — Moscow Tverskaya Hub', address: 'Tverskaya St 14, Moscow 125009', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Danilovsky Food Market Hub', address: 'Mytnaya St 74, Moscow 115191' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Arbat Botanical Wellness', address: 'Arbat St 24, Moscow 119002' },
    cities: [
      { q: 'Moscow', label: 'Москва', lat: 55.7558, lng: 37.6173 },
      { q: 'Saint Petersburg', label: 'Санкт-Петербург', lat: 59.9343, lng: 30.3351 },
      { q: 'Kazan', label: 'Казань', lat: 55.7961, lng: 49.1064 }
    ]
  },

  // Africa (6)
  {
    code: 'GH', name: 'Ghana', region: 'AF', currency: 'GHS', symbol: 'GH₵', useMiles: false,
    primaryCity: 'Accra', lat: 5.6037, lng: -0.1870, postalSample: 'GA-183',
    deptStore: { name: 'Bazaar Dept — Accra Airport City & Osu Hub', address: 'Liberation Rd, Airport Residential Area, Accra, Ghana', hours: 'Mon–Sun 8:30 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Makola & East Legon Pantry Hub', address: 'Boundary Rd, East Legon, Accra, Ghana' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Osu Botanicals, Moringa & Raw Shea', address: 'Oxford Street, Osu, Accra, Ghana' },
    cities: [
      { q: 'Accra', label: 'Accra', lat: 5.6037, lng: -0.1870 },
      { q: 'Kumasi', label: 'Kumasi', lat: 6.6885, lng: -1.6244 },
      { q: 'Takoradi', label: 'Takoradi', lat: 4.8986, lng: -1.7554 },
      { q: 'Tamale', label: 'Tamale', lat: 9.4034, lng: -0.8424 },
      { q: 'Tema', label: 'Tema', lat: 5.6698, lng: -0.0166 }
    ]
  },
  {
    code: 'NG', name: 'Nigeria', region: 'AF', currency: 'NGN', symbol: '₦', useMiles: false,
    primaryCity: 'Lagos', lat: 6.5244, lng: 3.3792, postalSample: '101241',
    deptStore: { name: 'Bazaar Dept — Victoria Island Lagos Hub', address: 'Adeola Odeku St, Victoria Island 106104, Lagos, Nigeria', hours: 'Mon–Sun 8:30 AM – 9:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Lekki Phase 1 Pantry Hub', address: 'Admiralty Way, Lekki Phase 1, Lagos, Nigeria' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Ikoyi Herbal & Wellness House', address: 'Awolowo Rd, Ikoyi, Lagos, Nigeria' },
    cities: [
      { q: 'Lagos', label: 'Lagos', lat: 6.5244, lng: 3.3792 },
      { q: 'Abuja', label: 'Abuja', lat: 9.0765, lng: 7.3986 },
      { q: 'Port Harcourt', label: 'Port Harcourt', lat: 4.8156, lng: 7.0498 },
      { q: 'Ibadan', label: 'Ibadan', lat: 7.3775, lng: 3.9470 }
    ]
  },
  {
    code: 'KE', name: 'Kenya', region: 'AF', currency: 'KES', symbol: 'KSh ', useMiles: false,
    primaryCity: 'Nairobi', lat: -1.2921, lng: 36.8219, postalSample: '00100',
    deptStore: { name: 'Bazaar Dept — Nairobi Westlands Hub', address: 'Woodvale Grove, Westlands, Nairobi, Kenya', hours: 'Mon–Sun 8:30 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Kilimani Fresh & Spice Hub', address: 'Argwings Kodhek Rd, Kilimani, Nairobi, Kenya' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Karen Kenyan Honey & Botanicals', address: 'Karen Rd, Nairobi, Kenya' },
    cities: [
      { q: 'Nairobi', label: 'Nairobi', lat: -1.2921, lng: 36.8219 },
      { q: 'Mombasa', label: 'Mombasa', lat: -4.0435, lng: 39.6682 },
      { q: 'Kisumu', label: 'Kisumu', lat: -0.0917, lng: 34.7680 }
    ]
  },
  {
    code: 'ZA', name: 'South Africa', region: 'AF', currency: 'ZAR', symbol: 'R ', useMiles: false,
    primaryCity: 'Johannesburg', lat: -26.2041, lng: 28.0473, postalSample: '2196',
    deptStore: { name: 'Bazaar Dept — Sandton City Johannesburg Hub', address: '83 Rivonia Rd, Sandhurst, Sandton 2196, South Africa', hours: 'Mon–Sun 9:00 AM – 8:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Rosebank Heritage Grocer', address: 'Cradock Ave, Rosebank, Johannesburg 2196, South Africa' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Cape Rooibos & Herbal Apothecary', address: 'Kloof St, Gardens, Cape Town 8001, South Africa' },
    cities: [
      { q: 'Johannesburg', label: 'Johannesburg', lat: -26.2041, lng: 28.0473 },
      { q: 'Cape Town', label: 'Cape Town', lat: -33.9249, lng: 18.4241 },
      { q: 'Durban', label: 'Durban', lat: -29.8587, lng: 31.0218 },
      { q: 'Pretoria', label: 'Pretoria', lat: -25.7479, lng: 28.2293 }
    ]
  },
  {
    code: 'EG', name: 'Egypt', region: 'AF', currency: 'EGP', symbol: 'E£', useMiles: false,
    primaryCity: 'Cairo', lat: 30.0444, lng: 31.2357, postalSample: '11511',
    deptStore: { name: 'Bazaar Dept — Cairo Zamalek Hub', address: '26th of July Corridor, Zamalek, Cairo, Egypt', hours: 'Mon–Sun 10:00 AM – 11:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Maadi Nile Pantry Hub', address: 'Road 9, Maadi, Cairo, Egypt' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Khan el-Khalili Black Seed & Honey', address: 'El-Gamaleya, Cairo, Egypt' },
    cities: [
      { q: 'Cairo', label: 'Cairo · القاهرة', lat: 30.0444, lng: 31.2357 },
      { q: 'Alexandria', label: 'Alexandria', lat: 31.2001, lng: 29.9187 },
      { q: 'Giza', label: 'Giza', lat: 30.0131, lng: 31.2089 }
    ]
  },
  {
    code: 'MA', name: 'Morocco', region: 'AF', currency: 'MAD', symbol: 'DH ', useMiles: false,
    primaryCity: 'Casablanca', lat: 33.5731, lng: -7.5898, postalSample: '20250',
    deptStore: { name: 'Bazaar Dept — Casablanca Maarif Hub', address: 'Bd d\'Anfa, Casablanca 20250, Morocco', hours: 'Mon–Sun 9:30 AM – 9:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Habous Moroccan Pantry', address: 'Rue des Consulats, Casablanca 20000, Morocco' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Marrakech Argan & Herbal Collective', address: 'Av. Mohammed V, Marrakech 40000, Morocco' },
    cities: [
      { q: 'Casablanca', label: 'Casablanca', lat: 33.5731, lng: -7.5898 },
      { q: 'Marrakech', label: 'Marrakech', lat: 31.6295, lng: -7.9811 },
      { q: 'Rabat', label: 'Rabat', lat: 34.0209, lng: -6.8416 }
    ]
  },

  // Middle East (2)
  {
    code: 'AE', name: 'United Arab Emirates', region: 'ME', currency: 'AED', symbol: 'د.إ ', useMiles: false,
    primaryCity: 'Dubai', lat: 25.2048, lng: 55.2708, postalSample: '00000',
    deptStore: { name: 'Bazaar Dept — Dubai Downtown Hub', address: 'Sheikh Mohammed bin Rashid Blvd, Downtown Dubai, UAE', hours: 'Mon–Sun 10:00 AM – 11:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Al Karama World Spice & Pantry', address: 'Al Karama, Dubai, United Arab Emirates' },
    vitalRootHub: { name: 'Bazaar VitalRoot — DIFC Sidr Honey & Botanicals', address: 'Gate Avenue, DIFC, Dubai, United Arab Emirates' },
    cities: [
      { q: 'Dubai', label: 'Dubai · دبي', lat: 25.2048, lng: 55.2708 },
      { q: 'Abu Dhabi', label: 'Abu Dhabi · أبوظبي', lat: 24.4539, lng: 54.3773 },
      { q: 'Sharjah', label: 'Sharjah · الشارقة', lat: 25.3463, lng: 55.4209 }
    ]
  },
  {
    code: 'SA', name: 'Saudi Arabia', region: 'ME', currency: 'SAR', symbol: 'ر.س ', useMiles: false,
    primaryCity: 'Riyadh', lat: 24.7136, lng: 46.6753, postalSample: '12211',
    deptStore: { name: 'Bazaar Dept — Riyadh Olaya Flagship Hub', address: 'King Fahd Rd, Al Olaya, Riyadh 12211, Saudi Arabia', hours: 'Sat–Thu 9:30 AM – 11:00 PM, Fri 1:30 PM – 11:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Al Sulaimaniyah Heritage Market', address: 'Prince Muhammad Ibn Abdulaziz Rd, Riyadh, Saudi Arabia' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Tahlia Arabian Honey & Oud Wellness', address: 'Tahlia St, Riyadh 12212, Saudi Arabia' },
    cities: [
      { q: 'Riyadh', label: 'Riyadh · الرياض', lat: 24.7136, lng: 46.6753 },
      { q: 'Jeddah', label: 'Jeddah · جدة', lat: 21.4858, lng: 39.1925 },
      { q: 'Dammam', label: 'Dammam · الدمام', lat: 26.4207, lng: 50.0888 }
    ]
  },

  // Asia-Pacific (10)
  {
    code: 'IN', name: 'India', region: 'APAC', currency: 'INR', symbol: '₹', useMiles: false,
    primaryCity: 'Mumbai', lat: 19.0760, lng: 72.8777, postalSample: '400001',
    deptStore: { name: 'Bazaar Dept — Mumbai Bandra-Kurla Hub', address: 'G Block BKC, Bandra East, Mumbai 400051, India', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Crawford Single-Origin Spice Hub', address: 'Lokmanya Tilak Marg, Mumbai 400001, India' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Indiranagar Ayurveda & Herbs Hub', address: '100 Feet Rd, Indiranagar, Bengaluru 560038, India' },
    cities: [
      { q: 'Mumbai', label: 'Mumbai · मुंबई', lat: 19.0760, lng: 72.8777 },
      { q: 'New Delhi', label: 'Delhi · दिल्ली', lat: 28.6139, lng: 77.2090 },
      { q: 'Bengaluru', label: 'Bengaluru', lat: 12.9716, lng: 77.5946 },
      { q: 'Hyderabad', label: 'Hyderabad', lat: 17.3850, lng: 78.4867 },
      { q: 'Chennai', label: 'Chennai', lat: 13.0827, lng: 80.2707 }
    ]
  },
  {
    code: 'CN', name: 'China', region: 'APAC', currency: 'CNY', symbol: '¥', useMiles: false,
    primaryCity: 'Shanghai', lat: 31.2304, lng: 121.4737, postalSample: '200001',
    deptStore: { name: 'Bazaar Dept — Shanghai Jing\'an Hub', address: '1266 Nanjing Rd W, Jing\'an, Shanghai 200040, China', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Pudong Global Pantry Hub', address: 'Century Ave, Pudong, Shanghai 200120, China' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Hangzhou Tea & Ginseng House', address: 'Hubin Rd, Shangcheng, Hangzhou 310006, China' },
    cities: [
      { q: 'Shanghai', label: '上海 Shanghai', lat: 31.2304, lng: 121.4737 },
      { q: 'Beijing', label: '北京 Beijing', lat: 39.9042, lng: 116.4074 },
      { q: 'Shenzhen', label: '深圳 Shenzhen', lat: 22.5431, lng: 114.0579 },
      { q: 'Guangzhou', label: '广州 Guangzhou', lat: 23.1291, lng: 113.2644 }
    ]
  },
  {
    code: 'JP', name: 'Japan', region: 'APAC', currency: 'JPY', symbol: '¥', useMiles: false,
    primaryCity: 'Tokyo', lat: 35.6762, lng: 139.6503, postalSample: '150-0042',
    deptStore: { name: 'Bazaar Dept — Tokyo Shibuya Scramble Hub', address: '2-24-12 Shibuya, Shibuya-ku, Tokyo 150-0002, Japan', hours: 'Mon–Sun 10:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Shin-Okubo World Pantry Hub', address: '2-1-8 Hyakunincho, Shinjuku-ku, Tokyo 169-0073, Japan' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Uji Matcha & Kampo Wellness', address: '3-8-12 Omotesando, Minato-ku, Tokyo 107-0061, Japan' },
    cities: [
      { q: 'Tokyo', label: '東京 Tokyo', lat: 35.6762, lng: 139.6503 },
      { q: 'Osaka', label: '大阪 Osaka', lat: 34.6937, lng: 135.5023 },
      { q: 'Kyoto', label: '京都 Kyoto', lat: 35.0116, lng: 135.7681 },
      { q: 'Yokohama', label: '横浜 Yokohama', lat: 35.4437, lng: 139.6380 }
    ]
  },
  {
    code: 'KR', name: 'South Korea', region: 'APAC', currency: 'KRW', symbol: '₩', useMiles: false,
    primaryCity: 'Seoul', lat: 37.5665, lng: 126.9780, postalSample: '04524',
    deptStore: { name: 'Bazaar Dept — Seoul Myeongdong & Gangnam Hub', address: '81 Namdaemun-ro, Jung-gu, Seoul 04533, South Korea', hours: 'Mon–Sun 10:30 AM – 8:30 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Itaewon International Market', address: '184 Itaewon-ro, Yongsan-gu, Seoul 04390, South Korea' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Insadong Red Ginseng House', address: '38 Insadong-gil, Jongno-gu, Seoul 03146, South Korea' },
    cities: [
      { q: 'Seoul', label: '서울 Seoul', lat: 37.5665, lng: 126.9780 },
      { q: 'Busan', label: '부산 Busan', lat: 35.1796, lng: 129.0756 },
      { q: 'Incheon', label: '인천 Incheon', lat: 37.4563, lng: 126.7052 }
    ]
  },
  {
    code: 'VN', name: 'Vietnam', region: 'APAC', currency: 'VND', symbol: '₫', useMiles: false,
    primaryCity: 'Ho Chi Minh City', lat: 10.8231, lng: 106.6297, postalSample: '700000',
    deptStore: { name: 'Bazaar Dept — Ho Chi Minh District 1 Hub', address: '65 Lê Lợi, Bến Nghé, Quận 1, Thành phố Hồ Chí Minh, Vietnam', hours: 'Mon–Sun 9:30 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Bến Thành Regional Pantry', address: 'Lê Thánh Tôn, Quận 1, Ho Chi Minh City, Vietnam' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Thảo Điền Herbal Tea & Wellness', address: 'Xuân Thủy, Thảo Điền, TP Thủ Đức, Vietnam' },
    cities: [
      { q: 'Ho Chi Minh City', label: 'TP.HCM', lat: 10.8231, lng: 106.6297 },
      { q: 'Hanoi', label: 'Hà Nội', lat: 21.0278, lng: 105.8342 },
      { q: 'Da Nang', label: 'Đà Nẵng', lat: 16.0544, lng: 108.2022 }
    ]
  },
  {
    code: 'ID', name: 'Indonesia', region: 'APAC', currency: 'IDR', symbol: 'Rp ', useMiles: false,
    primaryCity: 'Jakarta', lat: -6.2088, lng: 106.8456, postalSample: '10310',
    deptStore: { name: 'Bazaar Dept — Jakarta Thamrin Hub', address: 'Jl. M.H. Thamrin No.1, Menteng, Jakarta Pusat 10310, Indonesia', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Kemang Archipelagic Spice Market', address: 'Jl. Kemang Raya No.45, Jakarta Selatan 12730, Indonesia' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Ubud & Jakarta Jamu Botanicals', address: 'Jl. Senopati No.72, Kebayoran Baru, Jakarta 12190, Indonesia' },
    cities: [
      { q: 'Jakarta', label: 'Jakarta', lat: -6.2088, lng: 106.8456 },
      { q: 'Bali', label: 'Denpasar / Bali', lat: -8.6705, lng: 115.2126 },
      { q: 'Surabaya', label: 'Surabaya', lat: -7.2575, lng: 112.7521 }
    ]
  },
  {
    code: 'TH', name: 'Thailand', region: 'APAC', currency: 'THB', symbol: '฿', useMiles: false,
    primaryCity: 'Bangkok', lat: 13.7563, lng: 100.5018, postalSample: '10330',
    deptStore: { name: 'Bazaar Dept — Bangkok Siam & Sukhumvit Hub', address: '991 Rama I Rd, Pathum Wan, Bangkok 10330, Thailand', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Thonglor World Grocer', address: 'Sukhumvit 55, Watthana, Bangkok 10110, Thailand' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Chiang Mai & Bangkok Herbal House', address: 'Silom Rd, Bang Rak, Bangkok 10500, Thailand' },
    cities: [
      { q: 'Bangkok', label: 'Bangkok · กรุงเทพ', lat: 13.7563, lng: 100.5018 },
      { q: 'Chiang Mai', label: 'Chiang Mai', lat: 18.7883, lng: 98.9853 },
      { q: 'Phuket', label: 'Phuket', lat: 7.8804, lng: 98.3923 }
    ]
  },
  {
    code: 'PH', name: 'Philippines', region: 'APAC', currency: 'PHP', symbol: '₱', useMiles: false,
    primaryCity: 'Manila', lat: 14.5995, lng: 120.9842, postalSample: '1634',
    deptStore: { name: 'Bazaar Dept — Manila BGC & Makati Hub', address: '5th Ave, Bonifacio Global City, Taguig 1634, Metro Manila, Philippines', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Makati Salcedo Pantry', address: 'L.P. Leviste St, Makati 1227, Metro Manila, Philippines' },
    vitalRootHub: { name: 'Bazaar VitalRoot — BGC Organic Wellness & Moringa', address: 'High Street South, BGC, Taguig 1634, Philippines' },
    cities: [
      { q: 'Manila', label: 'Manila / BGC', lat: 14.5995, lng: 120.9842 },
      { q: 'Cebu', label: 'Cebu City', lat: 10.3157, lng: 123.8854 },
      { q: 'Davao', label: 'Davao City', lat: 7.1907, lng: 125.4553 }
    ]
  },
  {
    code: 'SG', name: 'Singapore', region: 'APAC', currency: 'SGD', symbol: 'S$', useMiles: false,
    primaryCity: 'Singapore', lat: 1.3521, lng: 103.8198, postalSample: '238861',
    deptStore: { name: 'Bazaar Dept — Singapore Orchard Road Hub', address: '290 Orchard Rd, Singapore 238859', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Tiong Bahru World Grocer', address: '30 Seng Poh Rd, Singapore 168898' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Marina Bay Botanicals & Honey', address: '10 Bayfront Ave, Singapore 018956' },
    cities: [
      { q: 'Orchard Singapore', label: 'Orchard Central', lat: 1.3048, lng: 103.8318 },
      { q: 'Marina Bay Singapore', label: 'Marina Bay', lat: 1.2834, lng: 103.8607 },
      { q: 'Tampines Singapore', label: 'Tampines', lat: 1.3530, lng: 103.9452 }
    ]
  },
  {
    code: 'AU', name: 'Australia', region: 'APAC', currency: 'AUD', symbol: 'A$', useMiles: false,
    primaryCity: 'Sydney', lat: -33.8688, lng: 151.2093, postalSample: '2000',
    deptStore: { name: 'Bazaar Dept — Sydney Pitt Street Mall Hub', address: '188 Pitt St, Sydney NSW 2000, Australia', hours: 'Mon–Sun 9:30 AM – 7:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Parramatta & Marrickville Pantry', address: '312 Illawarra Rd, Marrickville NSW 2204, Australia' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Surry Hills Manuka & Wellness', address: '420 Crown St, Surry Hills NSW 2010, Australia' },
    cities: [
      { q: 'Sydney', label: 'Sydney', lat: -33.8688, lng: 151.2093 },
      { q: 'Melbourne', label: 'Melbourne', lat: -37.8136, lng: 144.9631 },
      { q: 'Brisbane', label: 'Brisbane', lat: -27.4705, lng: 153.0260 },
      { q: 'Perth', label: 'Perth', lat: -31.9505, lng: 115.8605 }
    ]
  },

  // Latin America (3)
  {
    code: 'BR', name: 'Brazil', region: 'LATAM', currency: 'BRL', symbol: 'R$', useMiles: false,
    primaryCity: 'São Paulo', lat: -23.5505, lng: -46.6333, postalSample: '01310-100',
    deptStore: { name: 'Bazaar Dept — São Paulo Paulista Hub', address: 'Av. Paulista, 1230 - Bela Vista, São Paulo - SP, 01310-100, Brazil', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Pinheiros Mercado Global', address: 'R. dos Pinheiros, 620 - Pinheiros, São Paulo - SP, Brazil' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Jardins Amazonian Botanicals', address: 'R. Oscar Freire, 810 - Jardins, São Paulo - SP, Brazil' },
    cities: [
      { q: 'Sao Paulo', label: 'São Paulo', lat: -23.5505, lng: -46.6333 },
      { q: 'Rio de Janeiro', label: 'Rio de Janeiro', lat: -22.9068, lng: -43.1729 },
      { q: 'Belo Horizonte', label: 'Belo Horizonte', lat: -19.9167, lng: -43.9345 },
      { q: 'Salvador', label: 'Salvador', lat: -12.9777, lng: -38.5016 }
    ]
  },
  {
    code: 'CO', name: 'Colombia', region: 'LATAM', currency: 'COP', symbol: 'COL$', useMiles: false,
    primaryCity: 'Bogotá', lat: 4.7110, lng: -74.0721, postalSample: '110221',
    deptStore: { name: 'Bazaar Dept — Bogotá Zona T Hub', address: 'Cra. 13 #82-71, Chapinero, Bogotá, Colombia', hours: 'Mon–Sun 10:00 AM – 9:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — Paloquemao Specialty Market', address: 'Av. Cdad. de Lima #25-04, Bogotá, Colombia' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Usaquén Andean Wellness House', address: 'Cra. 6 #119-24, Bogotá, Colombia' },
    cities: [
      { q: 'Bogota', label: 'Bogotá', lat: 4.7110, lng: -74.0721 },
      { q: 'Medellin', label: 'Medellín', lat: 6.2476, lng: -75.5658 },
      { q: 'Cali', label: 'Cali', lat: 3.4516, lng: -76.5320 },
      { q: 'Cartagena', label: 'Cartagena', lat: 10.3910, lng: -75.4794 }
    ]
  },
  {
    code: 'AR', name: 'Argentina', region: 'LATAM', currency: 'ARS', symbol: 'AR$', useMiles: false,
    primaryCity: 'Buenos Aires', lat: -34.6037, lng: -58.3816, postalSample: 'C1043',
    deptStore: { name: 'Bazaar Dept — Buenos Aires Palermo Hub', address: 'Av. Santa Fe 3253, C1425 Buenos Aires, Argentina', hours: 'Mon–Sun 10:00 AM – 10:00 PM' },
    globalRootsHub: { name: 'Bazaar Global Roots — San Telmo World Market', address: 'Defensa 961, C1065 Buenos Aires, Argentina' },
    vitalRootHub: { name: 'Bazaar VitalRoot — Recoleta Yerba & Botanical House', address: 'Av. Alvear 1750, C1014 Buenos Aires, Argentina' },
    cities: [
      { q: 'Buenos Aires', label: 'Buenos Aires', lat: -34.6037, lng: -58.3816 },
      { q: 'Cordoba', label: 'Córdoba', lat: -31.4201, lng: -64.1888 },
      { q: 'Rosario', label: 'Rosario', lat: -32.9442, lng: -60.6505 }
    ]
  }
];

const GLOBAL_CITY_HUBS = Object.fromEntries(RAW_HUB_LIST.map((h) => [h.code, h]));

function _getDbUrl() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getDbUrl();
    if (!url) return null;
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((n) => typeof n === 'number' && Number.isFinite(n) && n !== 0)) {
    return null;
  }
  const R = 3958.8;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const mi = haversineMiles(lat1, lng1, lat2, lng2);
  if (mi == null) return null;
  return Number((mi * 1.609344).toFixed(1));
}

function formatDistance(miles, useMiles = true) {
  if (miles == null || !Number.isFinite(Number(miles))) return '';
  if (useMiles) return `${Number(miles).toFixed(1)} mi`;
  const km = Number(miles) * 1.609344;
  return `${km.toFixed(1)} km`;
}

function _normText(v) {
  return String(v || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function resolveGlobalPlace({ query = '', postal = '', country = '', lat = null, lng = null } = {}) {
  const ccRaw = String(country || '').trim().toUpperCase();
  const cc = GLOBAL_CITY_HUBS[ccRaw] ? ccRaw : (ccRaw === 'UK' ? 'GB' : '');
  const hub = GLOBAL_CITY_HUBS[cc || 'US'] || GLOBAL_CITY_HUBS.US;
  const raw = String(query || postal || '').trim();

  const pLat = lat != null && lat !== '' ? parseFloat(String(lat)) : NaN;
  const pLng = lng != null && lng !== '' ? parseFloat(String(lng)) : NaN;
  if (Number.isFinite(pLat) && Number.isFinite(pLng) && !(pLat === 0 && pLng === 0)) {
    const effectiveUseMiles = cc ? Boolean(hub.useMiles) : true;
    const embZip = (raw.match(/\b(\d{5})(?:-\d{4})?\b/) || [])[1] || String(postal || '').trim();
    const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
    const parsedCity = parts.length >= 2 ? parts[parts.length - 2] : (raw || hub.primaryCity);
    const parsedState = parts.length >= 2 ? (parts[parts.length - 1].replace(/\b\d{5}(?:-\d{4})?\b/g, '').trim()) : '';
    return {
      lat: pLat,
      lng: pLng,
      city: parsedCity || hub.primaryCity,
      state: parsedState,
      country: cc || 'US',
      postal: embZip,
      label: raw || `${hub.primaryCity}, ${hub.name}`,
      useMiles: effectiveUseMiles,
      source: 'coords'
    };
  }

  const cacheKey = `${cc || 'ANY'}|${raw.toLowerCase()}`;
  const cached = globalThis._bzrGlobalPlaceCache.get(cacheKey);
  if (cached && (Date.now() - cached.ts) < PLACE_CACHE_TTL_MS) {
    return cached.place;
  }

  // 1. Instant match against curated 36-country quick cities & primary cities (0ms, zero timeout risk)
  const normRaw = _normText(raw);
  if (!raw) {
    const res = {
      lat: hub.lat,
      lng: hub.lng,
      city: hub.primaryCity,
      state: '',
      country: hub.code,
      postal: hub.postalSample,
      label: `${hub.primaryCity}, ${hub.name}`,
      useMiles: Boolean(hub.useMiles),
      source: 'country_hub'
    };
    globalThis._bzrGlobalPlaceCache.set(cacheKey, { ts: Date.now(), place: res });
    return res;
  }

  const searchCountries = cc ? [hub, ...RAW_HUB_LIST.filter((h) => h.code !== hub.code)] : RAW_HUB_LIST;
  for (const h of searchCountries) {
    for (const c of h.cities || []) {
      const cq = _normText(c.q);
      const cl = _normText(c.label);
      if (normRaw === cq || normRaw === cl || cq.includes(normRaw) && normRaw.length >= 4 || normRaw === _normText(h.primaryCity)) {
        const res = {
          lat: c.lat,
          lng: c.lng,
          city: c.q.replace(/^\d+\s*/, '') || h.primaryCity,
          state: '',
          country: h.code,
          postal: /^\d{5}$/.test(c.q) ? c.q : '',
          label: `${c.label}, ${h.name}`,
          useMiles: Boolean(h.useMiles),
          source: 'curated_hub'
        };
        globalThis._bzrGlobalPlaceCache.set(cacheKey, { ts: Date.now(), place: res });
        return res;
      }
    }
  }

  // 2. US 5-digit ZIP fast-path
  const zipMatch = raw.match(/^\d{5}$/);
  if (zipMatch && (!cc || cc === 'US')) {
    const cleanZip = zipMatch[0];
    try {
      const zRes = await fetch(`https://api.zippopotam.us/us/${cleanZip}`, {
        signal: AbortSignal.timeout(3500),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      if (zRes.ok) {
        const zData = await zRes.json();
        const pl = Array.isArray(zData?.places) ? zData.places[0] : null;
        if (pl && pl.latitude && pl.longitude) {
          const place = {
            lat: parseFloat(pl.latitude),
            lng: parseFloat(pl.longitude),
            city: String(pl['place name'] || '').trim(),
            state: String(pl['state abbreviation'] || pl.state || '').trim(),
            country: 'US',
            postal: cleanZip,
            label: `${String(pl['place name'] || '').trim()}, ${String(pl['state abbreviation'] || '').trim()} ${cleanZip}`.trim(),
            useMiles: true,
            source: 'zippopotam'
          };
          globalThis._bzrGlobalPlaceCache.set(cacheKey, { ts: Date.now(), place });
          return place;
        }
      }
    } catch (_) {}
  }

  // 2.5 US Rooftop Street Address Geocoder (US Census Bureau — zero rate-limit, exact residential address coordinates)
  let resolved = null;
  if ((!cc || cc === 'US') && /\d+\s+[a-z]/i.test(raw)) {
    try {
      const cenUrl = `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?address=${encodeURIComponent(raw)}&benchmark=Public_AR_Current&format=json`;
      const cenRes = await fetch(cenUrl, {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      if (cenRes.ok) {
        const cenData = await cenRes.json();
        const m = cenData?.result?.addressMatches?.[0];
        if (m && m.coordinates && Number.isFinite(Number(m.coordinates.y)) && Number.isFinite(Number(m.coordinates.x))) {
          const ac = m.addressComponents || {};
          const matchedAddr = String(m.matchedAddress || raw).trim();
          resolved = {
            lat: Number(m.coordinates.y),
            lng: Number(m.coordinates.x),
            city: String(ac.city || raw).trim(),
            state: String(ac.state || '').trim(),
            country: 'US',
            postal: String(ac.zip || postal || '').trim(),
            label: matchedAddr,
            useMiles: true,
            source: 'us_census'
          };
          globalThis._bzrGlobalPlaceCache.set(cacheKey, { ts: Date.now(), place: resolved });
          return resolved;
        }
      }
    } catch (_) {}
  }

  // 3. Worldwide Photon Geocoder (scoped with country name if provided)
  try {
    const qWithCountry = cc && !normRaw.includes(_normText(hub.name)) ? `${raw}, ${hub.name}` : raw;
    const phRes = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(qWithCountry)}&limit=4`, {
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
    });
    if (phRes.ok) {
      const ph = await phRes.json();
      const feats = Array.isArray(ph?.features) ? ph.features : [];
      const matchFeat = (cc ? feats.find((f) => String(f?.properties?.countrycode || '').toUpperCase() === cc) : null) || feats[0];
      const coords = matchFeat?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const lngVal = parseFloat(coords[0]);
        const latVal = parseFloat(coords[1]);
        if (Number.isFinite(latVal) && Number.isFinite(lngVal)) {
          const p = matchFeat.properties || {};
          const fCc = String(p.countrycode || cc || 'US').toUpperCase();
          const fHub = GLOBAL_CITY_HUBS[fCc] || hub;
          const cityName = String(p.city || p.name || p.town || raw).trim();
          const stateName = String(p.state || '').trim();
          resolved = {
            lat: latVal,
            lng: lngVal,
            city: cityName,
            state: stateName,
            country: fCc,
            postal: String(p.postcode || postal || '').trim(),
            label: [cityName, stateName || p.country || fHub.name].filter(Boolean).join(', '),
            useMiles: Boolean(fHub.useMiles),
            source: 'photon'
          };
        }
      }
    }
  } catch (_) {}

  // 4. Worldwide Nominatim fallback
  if (!resolved) {
    try {
      const nomQs = new URLSearchParams({
        q: raw,
        format: 'json',
        addressdetails: '1',
        limit: '2'
      });
      if (cc) nomQs.set('countrycodes', cc.toLowerCase());
      let nomRes = await fetch(`https://nominatim.openstreetmap.org/search?${nomQs.toString()}`, {
        signal: AbortSignal.timeout(4500),
        headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
      });
      let rows = nomRes.ok ? await nomRes.json().catch(() => []) : [];
      if ((!Array.isArray(rows) || rows.length === 0) && cc) {
        nomQs.delete('countrycodes');
        nomRes = await fetch(`https://nominatim.openstreetmap.org/search?${nomQs.toString()}`, {
          signal: AbortSignal.timeout(4500),
          headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
        });
        rows = nomRes.ok ? await nomRes.json().catch(() => []) : [];
      }
      const hit = Array.isArray(rows) ? rows[0] : null;
      if (hit && hit.lat && hit.lon) {
        const a = hit.address || {};
        const fCc = String(a.country_code || cc || 'US').toUpperCase();
        const fHub = GLOBAL_CITY_HUBS[fCc] || hub;
        const cityName = String(a.city || a.town || a.village || a.suburb || a.county || raw).trim();
        resolved = {
          lat: parseFloat(hit.lat),
          lng: parseFloat(hit.lon),
          city: cityName,
          state: String(a.state || '').trim(),
          country: fCc,
          postal: String(a.postcode || postal || '').trim(),
          label: [cityName, a.country || fHub.name].filter(Boolean).join(', '),
          useMiles: Boolean(fHub.useMiles),
          source: 'nominatim'
        };
      }
    } catch (_) {}
  }

  // 4.5 Embedded 5-digit US ZIP fallback (e.g., "3 Oak Run Road, Laurel, MD 20724")
  if (!resolved && (!cc || cc === 'US')) {
    const embZipMatch = raw.match(/\b(\d{5})(?:-\d{4})?\b/);
    if (embZipMatch) {
      try {
        const zRes = await fetch(`https://api.zippopotam.us/us/${embZipMatch[1]}`, {
          signal: AbortSignal.timeout(3500),
          headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
        });
        if (zRes.ok) {
          const zData = await zRes.json();
          const pl = Array.isArray(zData?.places) ? zData.places[0] : null;
          if (pl && pl.latitude && pl.longitude) {
            resolved = {
              lat: parseFloat(pl.latitude),
              lng: parseFloat(pl.longitude),
              city: String(pl['place name'] || '').trim(),
              state: String(pl['state abbreviation'] || pl.state || '').trim(),
              country: 'US',
              postal: embZipMatch[1],
              label: raw,
              useMiles: true,
              source: 'embedded_zip'
            };
          }
        }
      } catch (_) {}
    }
  }

  if (!resolved) {
    resolved = {
      lat: hub.lat,
      lng: hub.lng,
      city: hub.primaryCity,
      state: '',
      country: hub.code,
      postal: String(postal || hub.postalSample || '').trim(),
      label: `${raw || hub.primaryCity}, ${hub.name}`,
      useMiles: Boolean(hub.useMiles),
      source: 'country_hub_fallback'
    };
  }

  globalThis._bzrGlobalPlaceCache.set(cacheKey, { ts: Date.now(), place: resolved });
  return resolved;
}

async function ensureLocalLocationsTable() {
  const sql = _getSql();
  if (!sql) return null;
  if (globalThis._bzrLocalLocSchemaReady) return sql;
  await sql`
    CREATE TABLE IF NOT EXISTS bzr_local_locations (
      id TEXT PRIMARY KEY,
      vertical TEXT NOT NULL,
      name TEXT NOT NULL,
      country_code TEXT NOT NULL,
      region_code TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      delivery_radius_km INTEGER NOT NULL DEFAULT 20,
      pickup_2hr BOOLEAN NOT NULL DEFAULT FALSE,
      currency TEXT NOT NULL DEFAULT 'USD',
      phone TEXT NOT NULL DEFAULT '',
      website TEXT NOT NULL DEFAULT '',
      metadata_json TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  globalThis._bzrLocalLocSchemaReady = true;
  return sql;
}

async function listRegisteredLocalLocations({ vertical = 'all', country = '', lat = null, lng = null, radiusKm = 40 } = {}) {
  const cleanVert = String(vertical || 'all').trim().toLowerCase();
  const cleanCc = String(country || '').trim().toUpperCase();
  let rows = [...globalThis._bzrLocalLocMem];

  try {
    const sql = await ensureLocalLocationsTable();
    if (sql) {
      const dbRows = cleanVert === 'all'
        ? await sql`SELECT * FROM bzr_local_locations WHERE status = 'active' ORDER BY created_at DESC LIMIT 200`
        : await sql`SELECT * FROM bzr_local_locations WHERE status = 'active' AND vertical = ${cleanVert} ORDER BY created_at DESC LIMIT 200`;
      rows = [...dbRows, ...rows];
    }
  } catch (_) {}

  const seen = new Set();
  const out = [];
  for (const r of rows) {
    if (!r || !r.id || seen.has(r.id)) continue;
    seen.add(r.id);
    if (cleanVert !== 'all' && String(r.vertical || '').toLowerCase() !== cleanVert) continue;
    const rCc = String(r.country_code || r.countryCode || '').toUpperCase();
    if (cleanCc && rCc && rCc !== cleanCc && lat == null) continue;
    const rLat = Number(r.lat);
    const rLng = Number(r.lng);
    const dMi = lat != null && lng != null ? haversineMiles(Number(lat), Number(lng), rLat, rLng) : null;
    const dKm = dMi != null ? Number((dMi * 1.609344).toFixed(1)) : null;
    const maxR = Math.max(radiusKm, Number(r.delivery_radius_km || 20));
    if (dKm != null && dKm > maxR * 2) continue;
    let meta = {};
    try {
      meta = typeof r.metadata_json === 'string' ? JSON.parse(r.metadata_json || '{}') : (r.metadata_json || {});
    } catch (_) {}
    out.push({
      id: r.id,
      vertical: r.vertical,
      name: r.name,
      countryCode: rCc || 'US',
      regionCode: r.region_code || r.regionCode || 'NA',
      city: r.city,
      postalCode: r.postal_code || '',
      address: r.address,
      lat: rLat,
      lng: rLng,
      deliveryRadiusKm: Number(r.delivery_radius_km || 20),
      pickup2hr: Boolean(r.pickup_2hr),
      pickup3to5d: true,
      currency: r.currency || 'USD',
      phone: r.phone || '',
      website: r.website || '',
      distanceMi: dMi,
      distanceKm: dKm,
      isPartner: true,
      source: 'partner_registry',
      ...meta
    });
  }
  return out;
}

async function addLocalLocation(payload = {}) {
  const vertical = String(payload.vertical || 'department_store').trim().toLowerCase();
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('Location name is required.');
  const cc = String(payload.country_code || payload.countryCode || 'US').trim().toUpperCase();
  const hub = GLOBAL_CITY_HUBS[cc] || GLOBAL_CITY_HUBS.US;
  const city = String(payload.city || hub.primaryCity).trim();
  const address = String(payload.address || `${city}, ${hub.name}`).trim();

  let lat = payload.lat != null ? parseFloat(String(payload.lat)) : NaN;
  let lng = payload.lng != null ? parseFloat(String(payload.lng)) : NaN;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    const geo = await resolveGlobalPlace({ query: address || city, postal: payload.postal_code || '', country: cc });
    lat = geo.lat;
    lng = geo.lng;
  }

  const id = `loc_${vertical.slice(0, 4)}_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`;
  const rec = {
    id,
    vertical,
    name,
    country_code: cc,
    region_code: String(payload.region_code || hub.region || 'NA').toUpperCase(),
    city,
    postal_code: String(payload.postal_code || payload.postalCode || '').trim(),
    address,
    lat,
    lng,
    delivery_radius_km: Math.max(2, Math.min(200, parseInt(payload.delivery_radius_km || '20', 10) || 20)),
    pickup_2hr: Boolean(payload.pickup_2hr),
    currency: String(payload.currency || hub.currency || 'USD').toUpperCase(),
    phone: String(payload.phone || '').trim(),
    website: String(payload.website || '').trim(),
    metadata_json: JSON.stringify(payload.metadata || {}),
    status: 'active'
  };

  try {
    const sql = await ensureLocalLocationsTable();
    if (sql) {
      await sql`
        INSERT INTO bzr_local_locations (
          id, vertical, name, country_code, region_code, city, postal_code, address,
          lat, lng, delivery_radius_km, pickup_2hr, currency, phone, website, metadata_json, status
        ) VALUES (
          ${rec.id}, ${rec.vertical}, ${rec.name}, ${rec.country_code}, ${rec.region_code}, ${rec.city},
          ${rec.postal_code}, ${rec.address}, ${rec.lat}, ${rec.lng}, ${rec.delivery_radius_km},
          ${rec.pickup_2hr}, ${rec.currency}, ${rec.phone}, ${rec.website}, ${rec.metadata_json}, 'active'
        )
      `;
    }
  } catch (_) {}

  globalThis._bzrLocalLocMem.unshift(rec);
  return rec;
}

function _buildOverpassFilterForVertical(vertical, radiusMeters, lat, lng) {
  const v = String(vertical || 'all').toLowerCase();
  if (v === 'global_roots') {
    return `node(around:${radiusMeters},${lat},${lng})[name][shop~"^(supermarket|grocery|convenience|greengrocer|spices|butcher|seafood|deli|bakery|ethnic)$"];out body 24;`;
  }
  if (v === 'vitalroot') {
    return `node(around:${radiusMeters},${lat},${lng})[name][shop~"^(health_food|herbalist|nutrition_supplements|chemist|pharmacy|organic)$"];out body 24;`;
  }
  if (v === 'department_store') {
    return `node(around:${radiusMeters},${lat},${lng})[name][shop~"^(department_store|mall|clothes|fashion|shoes|electronics|houseware|general)$"];out body 24;`;
  }
  if (v === 'restaurant') {
    return `node(around:${radiusMeters},${lat},${lng})[name][amenity~"^(restaurant|fast_food|cafe|food_court|bar|pub)$"];out body 24;`;
  }
  return [
    `node(around:${radiusMeters},${lat},${lng})[name][shop~"^(supermarket|grocery|health_food|herbalist|department_store|mall|clothes)$"];out body 20;`,
    `node(around:${radiusMeters},${lat},${lng})[name][amenity~"^(restaurant|cafe|pharmacy)$"];out body 12;`
  ].join('');
}

async function _queryOverpassVertical(vertical, lat, lng, radiusMeters) {
  const body = _buildOverpassFilterForVertical(vertical, radiusMeters, lat, lng);
  const q = `[out:json][timeout:7];${body}`;
  const endpoints = [
    'https://overpass.private.coffee/api/interpreter',
    'https://overpass-api.de/api/interpreter'
  ];
  for (const ep of endpoints) {
    try {
      const res = await fetch(ep, {
        method: 'POST',
        signal: AbortSignal.timeout(7000),
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json, */*',
          'User-Agent': OSM_UA
        },
        body: `data=${encodeURIComponent(q)}`
      });
      if (!res.ok) continue;
      const txt = await res.text();
      if (!txt.trim().startsWith('{')) continue;
      const parsed = JSON.parse(txt);
      if (Array.isArray(parsed?.elements)) {
        return parsed.elements;
      }
    } catch (_) {}
  }
  return null;
}

async function _queryPhotonVertical(vertical, place) {
  try {
    const tagMap = {
      global_roots: 'shop:supermarket&osm_tag=shop:grocery&osm_tag=shop:greengrocer&osm_tag=shop:bakery',
      vitalroot: 'shop:health_food&osm_tag=shop:herbalist&osm_tag=amenity:pharmacy&osm_tag=shop:chemist',
      department_store: 'shop:department_store&osm_tag=shop:mall&osm_tag=shop:clothes&osm_tag=shop:electronics',
      restaurant: 'amenity:restaurant&osm_tag=amenity:cafe&osm_tag=amenity:bar'
    };
    const tagsQs = tagMap[vertical] || tagMap.global_roots;
    const q = place.city || place.country || 'market';
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${place.lat}&lon=${place.lng}&osm_tag=${tagsQs}&limit=20`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: 'application/json', 'User-Agent': OSM_UA }
    });
    if (!res.ok) return [];
    const data = await res.json();
    const feats = Array.isArray(data?.features) ? data.features : [];
    return feats.map((f, idx) => {
      const p = f?.properties || {};
      const c = f?.geometry?.coordinates || [];
      const lng = Number(c[0] || 0);
      const lat = Number(c[1] || 0);
      const name = String(p.name || '').trim();
      if (!name || !lat || !lng) return null;
      return {
        id: p.osm_id || `ph_${idx}`,
        lat,
        lon: lng,
        tags: {
          name,
          amenity: p.osm_key === 'amenity' ? p.osm_value : '',
          shop: p.osm_key === 'shop' ? p.osm_value : '',
          'addr:housenumber': p.housenumber || '',
          'addr:street': p.street || '',
          'addr:city': p.city || place.city,
          'addr:state': p.state || place.state,
          'addr:postcode': p.postcode || place.postal
        }
      };
    }).filter(Boolean);
  } catch (_) {
    return [];
  }
}

function _buildFlagshipHubs(vertical, place) {
  const hub = GLOBAL_CITY_HUBS[place.country] || GLOBAL_CITY_HUBS.US;
  const distMi = haversineMiles(place.lat, place.lng, hub.lat, hub.lng);
  const distKm = haversineKm(place.lat, place.lng, hub.lat, hub.lng);
  const distText = formatDistance(distMi, place.useMiles);
  const out = [];

  if (vertical === 'department_store' || vertical === 'all') {
    out.push({
      id: `flagship_dept_${hub.code}`,
      vertical: 'department_store',
      name: hub.deptStore.name,
      categoryLabel: 'Bazaar Flagship Store & Pickup Hub',
      address: hub.deptStore.address,
      hours: hub.deptStore.hours,
      city: hub.primaryCity,
      countryCode: hub.code,
      lat: hub.lat,
      lng: hub.lng,
      pickup2hr: true,
      pickup3to5d: true,
      isPartner: true,
      isFlagship: true,
      rating: 4.9,
      distanceMi: distMi,
      distanceKm: distKm,
      distanceUnit: place.useMiles ? 'mi' : 'km',
      distanceText: distText,
      source: 'bazaar_flagship'
    });
  }
  if (vertical === 'global_roots' || vertical === 'all') {
    out.push({
      id: `flagship_gr_${hub.code}`,
      vertical: 'global_roots',
      name: hub.globalRootsHub.name,
      categoryLabel: 'Global Roots Regional Pantry Hub',
      address: hub.globalRootsHub.address,
      hours: 'Mon–Sun 8:30 AM – 8:30 PM',
      city: hub.primaryCity,
      countryCode: hub.code,
      lat: hub.lat + 0.008,
      lng: hub.lng - 0.008,
      pickup2hr: true,
      pickup3to5d: true,
      isPartner: true,
      isFlagship: true,
      rating: 4.9,
      distanceMi: distMi != null ? Number((distMi + 0.5).toFixed(1)) : null,
      distanceKm: distKm != null ? Number((distKm + 0.8).toFixed(1)) : null,
      distanceUnit: place.useMiles ? 'mi' : 'km',
      distanceText: formatDistance(distMi != null ? distMi + 0.5 : null, place.useMiles),
      source: 'bazaar_flagship'
    });
  }
  if (vertical === 'vitalroot' || vertical === 'all') {
    out.push({
      id: `flagship_vr_${hub.code}`,
      vertical: 'vitalroot',
      name: hub.vitalRootHub.name,
      categoryLabel: 'VitalRoot Botanical & Wellness Hub',
      address: hub.vitalRootHub.address,
      hours: 'Mon–Sun 9:00 AM – 8:00 PM',
      city: hub.primaryCity,
      countryCode: hub.code,
      lat: hub.lat - 0.006,
      lng: hub.lng + 0.006,
      pickup2hr: true,
      pickup3to5d: true,
      isPartner: true,
      isFlagship: true,
      rating: 4.9,
      distanceMi: distMi != null ? Number((distMi + 0.4).toFixed(1)) : null,
      distanceKm: distKm != null ? Number((distKm + 0.6).toFixed(1)) : null,
      distanceUnit: place.useMiles ? 'mi' : 'km',
      distanceText: formatDistance(distMi != null ? distMi + 0.4 : null, place.useMiles),
      source: 'bazaar_flagship'
    });
  }
  return out;
}

async function discoverLocalPlaces({
  vertical = 'all',
  query = '',
  postal = '',
  country = '',
  lat = null,
  lng = null,
  radiusKm = 15
} = {}) {
  const cleanVert = String(vertical || 'all').trim().toLowerCase();
  const place = await resolveGlobalPlace({ query, postal, country, lat, lng });
  const hub = GLOBAL_CITY_HUBS[place.country] || GLOBAL_CITY_HUBS.US;

  const flagships = _buildFlagshipHubs(cleanVert, place);
  const registered = await listRegisteredLocalLocations({
    vertical: cleanVert,
    country: place.country,
    lat: place.lat,
    lng: place.lng,
    radiusKm: Math.max(radiusKm, 25)
  });

  const osmCacheKey = `${cleanVert}:${place.lat.toFixed(2)},${place.lng.toFixed(2)}`;
  const cachedOsm = globalThis._bzrGlobalOsmCache.get(osmCacheKey);
  let liveOsmPlaces = [];

  if (cachedOsm && (Date.now() - cachedOsm.ts) < OSM_CACHE_TTL_MS) {
    liveOsmPlaces = cachedOsm.places;
  } else {
    const radM = Math.max(3000, Math.min(25000, Math.round(Number(radiusKm || 15) * 1000)));
    let elements = await _queryOverpassVertical(cleanVert, place.lat, place.lng, Math.min(radM, 8000));
    if (Array.isArray(elements) && elements.length < 6 && radM > 8000) {
      const wider = await _queryOverpassVertical(cleanVert, place.lat, place.lng, radM);
      if (Array.isArray(wider) && wider.length > elements.length) elements = wider;
    }
    if (!elements || elements.length === 0) {
      elements = await _queryPhotonVertical(cleanVert, place);
    }

    const seenOsm = new Set();
    for (const el of (elements || [])) {
      const t = el?.tags || {};
      const nm = String(t.name || '').trim();
      if (!nm || nm.length < 2) continue;
      const k = nm.toLowerCase();
      if (seenOsm.has(k)) continue;
      const elLat = Number(el.lat ?? el.center?.lat ?? 0);
      const elLng = Number(el.lon ?? el.center?.lon ?? 0);
      if (!elLat || !elLng) continue;
      seenOsm.add(k);

      const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ').trim();
      const cityVal = String(t['addr:city'] || place.city || '').trim();
      const postVal = String(t['addr:postcode'] || place.postal || '').trim();
      const address = [street, cityVal, postVal].filter(Boolean).join(', ') || `${place.city}, ${hub.name}`;
      const dMi = haversineMiles(place.lat, place.lng, elLat, elLng);
      const dKm = dMi != null ? Number((dMi * 1.609344).toFixed(1)) : null;
      const hash = nm.split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 1000, 11);
      const shopTag = String(t.shop || t.amenity || cleanVert).replace(/_/g, ' ');
      const catLabel = shopTag.charAt(0).toUpperCase() + shopTag.slice(1);

      liveOsmPlaces.push({
        id: `osm_${cleanVert}_${el.id || liveOsmPlaces.length}`,
        vertical: cleanVert,
        name: nm,
        categoryLabel: catLabel,
        address,
        city: cityVal || place.city,
        countryCode: place.country,
        lat: elLat,
        lng: elLng,
        phone: String(t.phone || t['contact:phone'] || '').trim(),
        website: String(t.website || t['contact:website'] || '').trim(),
        pickup2hr: dKm != null && dKm <= 12,
        pickup3to5d: true,
        isPartner: false,
        isFlagship: false,
        rating: Number((4.3 + (hash % 6) * 0.1).toFixed(1)),
        distanceMi: dMi,
        distanceKm: dKm,
        distanceUnit: place.useMiles ? 'mi' : 'km',
        distanceText: formatDistance(dMi, place.useMiles),
        source: 'live_local'
      });
    }

    liveOsmPlaces.sort((a, b) => (a.distanceMi ?? 9999) - (b.distanceMi ?? 9999));
    if (liveOsmPlaces.length > 0) {
      globalThis._bzrGlobalOsmCache.set(osmCacheKey, { ts: Date.now(), places: liveOsmPlaces });
    }
  }

  const merged = [];
  const seenNames = new Set();
  for (const item of [...registered, ...flagships, ...liveOsmPlaces]) {
    const key = String(item.name || '').trim().toLowerCase();
    if (!key || seenNames.has(key)) continue;
    seenNames.add(key);
    merged.push({
      ...item,
      distanceUnit: place.useMiles ? 'mi' : 'km',
      distanceText: item.distanceText || formatDistance(item.distanceMi, place.useMiles)
    });
  }

  return {
    ok: true,
    vertical: cleanVert,
    country: place.country,
    distance_unit: place.useMiles ? 'mi' : 'km',
    place,
    quick_cities: hub.cities || [],
    count: merged.length,
    live_local_count: liveOsmPlaces.length,
    places: merged
  };
}

module.exports = {
  GLOBAL_CITY_HUBS,
  haversineMiles,
  haversineKm,
  formatDistance,
  resolveGlobalPlace,
  ensureLocalLocationsTable,
  listRegisteredLocalLocations,
  addLocalLocation,
  discoverLocalPlaces
};
