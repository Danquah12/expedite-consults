/**
 * ConnectLn Global Multi-Source & Multi-Language Profession Video Engine
 *
 * Pulls legitimate, verified, embeddable / open-licensed professional & skilled-trades videos
 * from around the world across ALL 22 ConnectLn profession enclaves and 21 major world languages,
 * uniting 7 legitimate global video platforms (NOT just YouTube):
 *
 *   1. Dailymotion Public Multilingual REST API  (allow_embed=true, native language filtering)
 *   2. PeerTube Federated World Network (SepiaSearch Global Index — universities, maker & science nodes)
 *   3. NASA Images & Video Library Public API    (U.S. Gov Public Domain direct MP4s)
 *   4. Internet Archive Open Education & World   (MIT OCW, Stanford, vocational & multilingual MP4/Embed)
 *   5. Wikimedia Commons Educational Video API   (CC-BY / Public Domain direct WebM/MP4)
 *   6. Vimeo Public Channels + oEmbed Verified   (Craft, Architecture, Design, Science, Technology)
 *   7. Global Multilingual YouTube RSS Feeds     (Verified international practitioner channels)
 *
 * Persisted additively in MongoDB Atlas (`connectln_global_videos`) so existing videos are NEVER lost.
 */

import type { Post } from "./connectln-data"
import type { LearnVideoSourceProvider } from "./skilled-trades-learn-by-doing-data"
import type { HarvestedMediaItem } from "./connectin-media-harvester"
import { getConnectLnMongoDb, isConnectLnMongoConfigured } from "./connectln-mongodb"
import { detectNonEnglishLanguageFromText } from "./video-source-language"

export type GlobalVideoSourceProvider = Exclude<LearnVideoSourceProvider, "connectln_native">

export interface GlobalLanguageSpec {
  code: string
  name: string
  nativeName: string
  flag: string
  label: string
  region: string
  /** Native-language profession keywords used to pull authentic global videos */
  queriesByEnclave: Partial<Record<string, string>>
  defaultQuery: string
}

export interface GlobalProfessionVideo {
  id: string
  sourceProvider: GlobalVideoSourceProvider
  sourceLabel: string
  externalId: string
  title: string
  description: string
  creatorName: string
  creatorHeadline: string
  creatorDomain: string
  enclaveId: string
  professionId: string
  categoryLabel: string
  sourceLanguage: string
  sourceLanguageLabel: string
  countryOrRegion: string
  youtubeId?: string
  embedUrl?: string
  directVideoUrl?: string
  sourceVideoUrl: string
  thumbnailUrl: string
  duration: string
  licenseLabel: string
  publishedAtIso: string
  syncedAtMs: number
  viewsCount: number
  hashtags: string[]
}

export interface GlobalVideoSyncMeta {
  lastSyncIso: string
  nextSyncIso: string
  totalVideos: number
  lastAddedCount: number
  triggeredBy: string
  sourceBreakdown: Record<string, number>
  languageBreakdown: Record<string, number>
  enclaveBreakdown: Record<string, number>
}

export const GLOBAL_VIDEO_SOURCE_META: Record<
  GlobalVideoSourceProvider,
  { label: string; shortLabel: string; icon: string; licenseDefault: string }
> = {
  dailymotion: {
    label: "Dailymotion Global",
    shortLabel: "Dailymotion",
    icon: "🌐",
    licenseDefault: "Verified Dailymotion Public Embed · Creator Attributed",
  },
  peertube: {
    label: "PeerTube Federated",
    shortLabel: "PeerTube",
    icon: "📡",
    licenseDefault: "PeerTube Open Federated Network · Creator Attributed",
  },
  nasa: {
    label: "NASA Public Library",
    shortLabel: "NASA",
    icon: "🚀",
    licenseDefault: "NASA Public Domain (U.S. Gov Open Media)",
  },
  archive_org: {
    label: "Internet Archive",
    shortLabel: "Archive.org",
    icon: "🏛️",
    licenseDefault: "Internet Archive Open Educational License",
  },
  wikimedia: {
    label: "Wikimedia Commons",
    shortLabel: "Wikimedia",
    icon: "📚",
    licenseDefault: "Wikimedia Commons CC-BY / Public Domain",
  },
  vibeloop: {
    label: "VibeLoop · ConnectLn 360",
    shortLabel: "VibeLoop",
    icon: "🎬",
    licenseDefault: "VibeLoop · ConnectLn 360 Native Creator Stream",
  },
  cern: {
    label: "CERN Open Videos",
    shortLabel: "CERN",
    icon: "⚛️",
    licenseDefault: "CERN Open Educational Media (CC-BY)",
  },
  ccc_media: {
    label: "CCC Engineering & Security",
    shortLabel: "CCC Media",
    icon: "🛡️",
    licenseDefault: "CCC Media Open Conference Archive (CC-BY)",
  },
  vimeo: {
    label: "Vimeo Channels",
    shortLabel: "Vimeo",
    icon: "🎬",
    licenseDefault: "Verified Vimeo Public Embed · Creator Attributed",
  },
  youtube: {
    label: "ConnectLn Global Streams",
    shortLabel: "ConnectLn Stream",
    icon: "🎬",
    licenseDefault: "Verified Creator Stream",
  },
  ted: {
    label: "TED Talks",
    shortLabel: "TED",
    icon: "🎤",
    licenseDefault: "TED Open Educational Embed",
  },
}

export const GLOBAL_MAJOR_LANGUAGES: GlobalLanguageSpec[] = [
  {
    code: "en",
    name: "English",
    nativeName: "English",
    flag: "🇺🇸",
    label: "🇺🇸 English",
    region: "Global",
    defaultQuery: "engineering carpentry medicine tutorial",
    queriesByEnclave: {
      trades_construction: "carpentry woodworking electrical plumbing tutorial",
      automotive_mechanics: "automotive engine repair diagnostics mechanic",
      healthcare_medicine: "clinical medicine nursing anatomy lecture",
      tech_software: "software engineering architecture programming lecture",
      tech_cybersecurity: "cybersecurity network defense tutorial",
      finance_accounting: "corporate finance accounting economics lecture",
      agriculture_natural_resources: "sustainable agriculture soil farming agronomy",
      manufacturing_industrial: "cnc machining welding metal fabrication",
      energy_utilities_environment: "solar power renewable energy engineering",
      science_laboratory_research: "chemistry physics laboratory experiment lecture",
      aviation_aerospace_maritime: "aerospace engineering aviation propulsion",
      culinary_hospitality_events: "culinary knife skills professional chef cooking",
      law_gov_defense: "constitutional law legal ethics lecture",
      education_workforce: "teaching pedagogy vocational training",
      creative_media_arts: "industrial design architecture filmmaking",
      telecom_digital_infrastructure: "fiber optics telecom electronics engineering",
      personal_services_wellness: "barbering tailoring fitness training",
      commerce_small_business: "small business logistics supply chain",
      community_civic_security: "emergency response firefighter safety training",
      campus_students: "university engineering mathematics lecture",
      veterans_military: "defense engineering aerospace logistics",
      franchise_networks: "operations management business scaling",
    },
  },
  {
    code: "es",
    name: "Spanish",
    nativeName: "Español",
    flag: "🇪🇸",
    label: "🇪🇸 Español",
    region: "Americas & Europe",
    defaultQuery: "carpinteria electricidad ingenieria curso",
    queriesByEnclave: {
      trades_construction: "carpinteria madera electricidad plomeria",
      automotive_mechanics: "mecanica automotriz motor diagnostico",
      healthcare_medicine: "medicina enfermeria anatomia clinica",
      tech_software: "programacion ingenieria software curso",
      tech_cybersecurity: "ciberseguridad redes informatica",
      finance_accounting: "finanzas contabilidad economia empresa",
      agriculture_natural_resources: "agricultura agronomia cultivo riego",
      manufacturing_industrial: "soldadura mecanizado cnc torno",
      energy_utilities_environment: "energia solar paneles fotovoltaicos",
      science_laboratory_research: "fisica quimica laboratorio ciencia",
      culinary_hospitality_events: "cocina profesional gastronomia chef",
      law_gov_defense: "derecho civil constitucional juridico",
      creative_media_arts: "arquitectura diseno grafico fotografia",
    },
  },
  {
    code: "fr",
    name: "French",
    nativeName: "Français",
    flag: "🇫🇷",
    label: "🇫🇷 Français",
    region: "Europe & Africa",
    defaultQuery: "menuiserie plomberie ingenierie formation",
    queriesByEnclave: {
      trades_construction: "menuiserie bois plomberie electricite chantier",
      automotive_mechanics: "mecanique automobile entretien moteur",
      healthcare_medicine: "medecine soins infirmiers anatomie",
      tech_software: "programmation developpement informatique cours",
      tech_cybersecurity: "cybersecurite reseaux systemes",
      finance_accounting: "finance comptabilite economie entreprise",
      agriculture_natural_resources: "agriculture agroecologie maraichage",
      manufacturing_industrial: "usinage soudure metallurgie industrie",
      energy_utilities_environment: "energie solaire photovoltaique reseau",
      science_laboratory_research: "physique chimie laboratoire recherche",
      culinary_hospitality_events: "cuisine francaise technique chef patisserie",
      law_gov_defense: "droit juridique gouvernance publique",
      creative_media_arts: "architecture design cinema montage",
    },
  },
  {
    code: "pt",
    name: "Portuguese",
    nativeName: "Português",
    flag: "🇧🇷",
    label: "🇧🇷 Português",
    region: "Americas, Europe & Africa",
    defaultQuery: "marcenaria eletrica engenharia aula",
    queriesByEnclave: {
      trades_construction: "marcenaria eletrica predial hidraulica obra",
      automotive_mechanics: "mecanica automotiva motor injecao",
      healthcare_medicine: "enfermagem medicina anatomia saude",
      tech_software: "programacao engenharia software tecnologia",
      finance_accounting: "financas contabilidade economia gestao",
      agriculture_natural_resources: "agricultura agronomia pecuaria solo",
      manufacturing_industrial: "soldagem usinagem torno mecanico",
      energy_utilities_environment: "energia solar fotovoltaica eletrica",
      culinary_hospitality_events: "gastronomia culinaria tecnica chef",
    },
  },
  {
    code: "de",
    name: "German",
    nativeName: "Deutsch",
    flag: "🇩🇪",
    label: "🇩🇪 Deutsch",
    region: "Europe",
    defaultQuery: "handwerk elektrotechnik maschinenbau",
    queriesByEnclave: {
      trades_construction: "tischlerei holzbearbeitung elektrotechnik handwerk",
      automotive_mechanics: "kfz mechatronik motor technik",
      healthcare_medicine: "medizin pflege anatomie klinik",
      tech_software: "informatik programmieren softwareentwicklung",
      tech_cybersecurity: "it sicherheit netzwerktechnik",
      manufacturing_industrial: "maschinenbau cnc fraesen schweisstechnik",
      energy_utilities_environment: "photovoltaik energietechnik stromnetz",
      science_laboratory_research: "physik chemie labor forschung",
      finance_accounting: "wirtschaft finanzen buchhaltung",
    },
  },
  {
    code: "it",
    name: "Italian",
    nativeName: "Italiano",
    flag: "🇮🇹",
    label: "🇮🇹 Italiano",
    region: "Europe",
    defaultQuery: "falegnameria ingegneria medicina corso",
    queriesByEnclave: {
      trades_construction: "falegnameria legno elettricista idraulica",
      automotive_mechanics: "meccanica auto motore officina",
      healthcare_medicine: "medicina infermieristica anatomia",
      tech_software: "programmazione informatica ingegneria",
      culinary_hospitality_events: "cucina italiana chef gastronomia",
      creative_media_arts: "architettura design restauro arte",
      agriculture_natural_resources: "agricoltura agronomia olivicoltura",
    },
  },
  {
    code: "nl",
    name: "Dutch",
    nativeName: "Nederlands",
    flag: "🇳🇱",
    label: "🇳🇱 Nederlands",
    region: "Europe",
    defaultQuery: "timmerwerk elektrotechniek techniek",
    queriesByEnclave: {
      trades_construction: "timmerwerk houtbewerking elektrotechniek bouw",
      energy_utilities_environment: "zonnepanelen energietransitie techniek",
      tech_software: "programmeren informatica techniek",
      healthcare_medicine: "geneeskunde verpleegkunde zorg",
    },
  },
  {
    code: "pl",
    name: "Polish",
    nativeName: "Polski",
    flag: "🇵🇱",
    label: "🇵🇱 Polski",
    region: "Europe",
    defaultQuery: "stolarstwo elektryka inzynieria poradnik",
    queriesByEnclave: {
      trades_construction: "stolarstwo elektryka hydraulika budowa",
      automotive_mechanics: "mechanika samochodowa diagnostyka",
      tech_software: "programowanie informatyka sieci",
      manufacturing_industrial: "spawanie obrobka cnc tokarstwo",
    },
  },
  {
    code: "ru",
    name: "Russian",
    nativeName: "Русский",
    flag: "🇷🇺",
    label: "🇷🇺 Русский",
    region: "Europe & Asia",
    defaultQuery: "столярное дело электромонтаж инженерия",
    queriesByEnclave: {
      trades_construction: "столярное дело электромонтаж ремонт строительство",
      automotive_mechanics: "автомеханика ремонт двигателя диагностика",
      tech_software: "программирование разработка алгоритмы",
      manufacturing_industrial: "сварка токарный станок металлообработка",
      science_laboratory_research: "физика химия лаборатория наука",
      healthcare_medicine: "медицина анатомия хирургия",
    },
  },
  {
    code: "tr",
    name: "Turkish",
    nativeName: "Türkçe",
    flag: "🇹🇷",
    label: "🇹🇷 Türkçe",
    region: "Europe & Asia",
    defaultQuery: "marangozluk elektrik muhendislik egitim",
    queriesByEnclave: {
      trades_construction: "marangozluk ahsap elektrik tesisat insaat",
      automotive_mechanics: "oto tamir motor mekanik",
      tech_software: "yazilim programlama bilgisayar muhendisligi",
      healthcare_medicine: "tip hemsirelik saglik anatomi",
      manufacturing_industrial: "kaynak cnc torna makine muhendisligi",
    },
  },
  {
    code: "ar",
    name: "Arabic",
    nativeName: "العربية",
    flag: "🇸🇦",
    label: "🇸🇦 العربية",
    region: "Middle East & North Africa",
    defaultQuery: "تعليم الهندسة الكهرباء البرمجة النجارة",
    queriesByEnclave: {
      trades_construction: "تعليم النجارة الكهرباء السباكة البناء",
      automotive_mechanics: "ميكانيكا السيارات صيانة المحرك",
      healthcare_medicine: "الطب التمريض التشريح السريري",
      tech_software: "تعليم البرمجة هندسة البرمجيات",
      tech_cybersecurity: "الامن السيبراني الشبكات",
      finance_accounting: "المحاسبة المالية الاقتصاد ادارة الاعمال",
      energy_utilities_environment: "الطاقة الشمسية الهندسة الكهربائية",
      agriculture_natural_resources: "الزراعة الحديثة الري التربة",
    },
  },
  {
    code: "hi",
    name: "Hindi",
    nativeName: "हिन्दी",
    flag: "🇮🇳",
    label: "🇮🇳 हिन्दी",
    region: "South Asia",
    defaultQuery: "electrical engineering woodworking medical hindi",
    queriesByEnclave: {
      trades_construction: "electrical wiring carpentry plumbing hindi training",
      automotive_mechanics: "car engine repair mechanic hindi",
      healthcare_medicine: "medical nursing anatomy clinical hindi",
      tech_software: "programming software engineering python hindi",
      agriculture_natural_resources: "modern farming agriculture hindi",
      energy_utilities_environment: "solar panel installation hindi",
      finance_accounting: "accounting finance gst business hindi",
    },
  },
  {
    code: "bn",
    name: "Bengali",
    nativeName: "বাংলা",
    flag: "🇧🇩",
    label: "🇧🇩 বাংলা",
    region: "South Asia",
    defaultQuery: "engineering electrical programming bangla",
    queriesByEnclave: {
      trades_construction: "electrical house wiring carpentry bangla",
      tech_software: "programming web development bangla",
      agriculture_natural_resources: "agriculture farming bangla",
      healthcare_medicine: "medical health nursing bangla",
    },
  },
  {
    code: "ur",
    name: "Urdu",
    nativeName: "اردو",
    flag: "🇵🇰",
    label: "🇵🇰 اردو",
    region: "South Asia",
    defaultQuery: "electrical engineering programming urdu",
    queriesByEnclave: {
      trades_construction: "electrical plumbing carpentry urdu tutorial",
      tech_software: "programming software engineering urdu",
      energy_utilities_environment: "solar system installation urdu",
      healthcare_medicine: "medical nursing lecture urdu",
    },
  },
  {
    code: "zh",
    name: "Chinese",
    nativeName: "简体中文",
    flag: "🇨🇳",
    label: "🇨🇳 中文",
    region: "East Asia",
    defaultQuery: "木工 工程 编程 医学 教学",
    queriesByEnclave: {
      trades_construction: "木工 榫卯 电工 建筑 装修",
      automotive_mechanics: "汽车维修 发动机 机械原理",
      healthcare_medicine: "医学 护理 解剖 临床",
      tech_software: "编程 软件工程 人工智能 教程",
      manufacturing_industrial: "数控加工 焊接 机械制造",
      science_laboratory_research: "物理 化学 实验 科学",
      culinary_hospitality_events: "厨师 刀工 烹饪 教学",
      energy_utilities_environment: "光伏 太阳能 电力工程",
    },
  },
  {
    code: "ja",
    name: "Japanese",
    nativeName: "日本語",
    flag: "🇯🇵",
    label: "🇯🇵 日本語",
    region: "East Asia",
    defaultQuery: "木工 大工 電気工事 プログラミング",
    queriesByEnclave: {
      trades_construction: "木工 継ぎ手 大工 電気工事 建築",
      automotive_mechanics: "自動車整備 エンジン メカニック",
      healthcare_medicine: "医学 看護 解剖学 医療",
      tech_software: "プログラミング ソフトウェア開発 エンジニア",
      manufacturing_industrial: "旋盤 溶接 金属加工 町工場",
      culinary_hospitality_events: "日本料理 包丁 技術 シェフ",
      science_laboratory_research: "物理 化学 実験 工学",
    },
  },
  {
    code: "ko",
    name: "Korean",
    nativeName: "한국어",
    flag: "🇰🇷",
    label: "🇰🇷 한국어",
    region: "East Asia",
    defaultQuery: "목공 전기공사 프로그래밍 공학",
    queriesByEnclave: {
      trades_construction: "목공 건축 전기공사 용접 타일",
      automotive_mechanics: "자동차 정비 엔진 진단",
      healthcare_medicine: "의학 간호학 해부학 임상",
      tech_software: "프로그래밍 소프트웨어 개발 코딩",
      manufacturing_industrial: "용접 cnc 가공 기계공학",
      culinary_hospitality_events: "요리 칼질 셰프 조리기술",
    },
  },
  {
    code: "vi",
    name: "Vietnamese",
    nativeName: "Tiếng Việt",
    flag: "🇻🇳",
    label: "🇻🇳 Tiếng Việt",
    region: "Southeast Asia",
    defaultQuery: "nghề mộc điện công nghiệp lập trình",
    queriesByEnclave: {
      trades_construction: "nghề mộc kỹ thuật điện xây dựng hàn",
      automotive_mechanics: "sửa chữa ô tô động cơ",
      tech_software: "lập trình công nghệ thông tin",
      agriculture_natural_resources: "nông nghiệp kỹ thuật trồng trọt",
    },
  },
  {
    code: "th",
    name: "Thai",
    nativeName: "ไทย",
    flag: "🇹🇭",
    label: "🇹🇭 ไทย",
    region: "Southeast Asia",
    defaultQuery: "งานไม้ ช่างไฟฟ้า วิศวกรรม สอน",
    queriesByEnclave: {
      trades_construction: "งานไม้ ช่างไฟฟ้า ช่างประปา ก่อสร้าง",
      automotive_mechanics: "ช่างยนต์ ซ่อมเครื่องยนต์",
      tech_software: "เขียนโปรแกรม วิศวกรรมซอฟต์แวร์",
      agriculture_natural_resources: "เกษตรกรรม ปลูกพืช",
    },
  },
  {
    code: "id",
    name: "Indonesian",
    nativeName: "Bahasa Indonesia",
    flag: "🇮🇩",
    label: "🇮🇩 Bahasa Indonesia",
    region: "Southeast Asia",
    defaultQuery: "pertukangan kayu teknik listrik pemrograman",
    queriesByEnclave: {
      trades_construction: "pertukangan kayu instalasi listrik bangunan las",
      automotive_mechanics: "mekanik mobil servis mesin otomotif",
      tech_software: "pemrograman teknik informatika coding",
      agriculture_natural_resources: "pertanian modern hidroponik agronomi",
      healthcare_medicine: "kedokteran keperawatan kesehatan",
    },
  },
  {
    code: "sw",
    name: "Swahili",
    nativeName: "Kiswahili",
    flag: "🇹🇿",
    label: "🇹🇿 Kiswahili",
    region: "East Africa",
    defaultQuery: "ufundi seremala umeme kilimo",
    queriesByEnclave: {
      trades_construction: "ufundi seremala umeme ujenzi mabomba",
      agriculture_natural_resources: "kilimo bora ufugaji udongo",
      healthcare_medicine: "afya uuguzi matibabu",
      commerce_small_business: "biashara ujasiriamali fedha",
    },
  },
]

const LANGUAGE_MAP = new Map<string, GlobalLanguageSpec>(
  GLOBAL_MAJOR_LANGUAGES.map((l) => [l.code, l])
)

const ENCLAVE_META: Record<
  string,
  { categoryLabel: string; defaultProfessionId: string; colorHex: string }
> = {
  trades_construction: { categoryLabel: "Skilled Trades & Construction", defaultProfessionId: "carpenter", colorHex: "7c4225" },
  automotive_mechanics: { categoryLabel: "Automotive & Fleet Mechanics", defaultProfessionId: "mechanic", colorHex: "9a3412" },
  agriculture_natural_resources: { categoryLabel: "Agriculture & Natural Resources", defaultProfessionId: "farmer", colorHex: "3f6212" },
  personal_services_wellness: { categoryLabel: "Personal Services & Wellness", defaultProfessionId: "barber", colorHex: "9d174d" },
  culinary_hospitality_events: { categoryLabel: "Culinary & Hospitality", defaultProfessionId: "caterer", colorHex: "be123c" },
  commerce_small_business: { categoryLabel: "Commerce & Small Business", defaultProfessionId: "general_contractor", colorHex: "b45309" },
  creative_media_arts: { categoryLabel: "Creative Media, Architecture & Design", defaultProfessionId: "creative_director", colorHex: "a21caf" },
  healthcare_medicine: { categoryLabel: "Healthcare & Clinical Medicine", defaultProfessionId: "physician", colorHex: "0f766e" },
  education_workforce: { categoryLabel: "Education & Workforce Training", defaultProfessionId: "educator", colorHex: "0e7490" },
  community_civic_security: { categoryLabel: "Emergency Response & Civic Safety", defaultProfessionId: "safety_officer", colorHex: "1e3a8a" },
  tech_cybersecurity: { categoryLabel: "Cybersecurity & Cloud Defense", defaultProfessionId: "cybersecurity_architect", colorHex: "0f172a" },
  tech_software: { categoryLabel: "Software Engineering & AI", defaultProfessionId: "software_engineer", colorHex: "1d4ed8" },
  law_gov_defense: { categoryLabel: "Law, Governance & Policy", defaultProfessionId: "attorney", colorHex: "312e81" },
  finance_accounting: { categoryLabel: "Finance, Accounting & Economics", defaultProfessionId: "financial_analyst", colorHex: "166534" },
  campus_students: { categoryLabel: "University & STEM Foundations", defaultProfessionId: "student", colorHex: "4338ca" },
  manufacturing_industrial: { categoryLabel: "Manufacturing, CNC & Welding", defaultProfessionId: "cnc_machinist", colorHex: "334155" },
  energy_utilities_environment: { categoryLabel: "Energy, Solar & Power Grids", defaultProfessionId: "solar_installer", colorHex: "15803d" },
  science_laboratory_research: { categoryLabel: "Science & Laboratory Research", defaultProfessionId: "research_scientist", colorHex: "6d28d9" },
  aviation_aerospace_maritime: { categoryLabel: "Aviation, Aerospace & Maritime", defaultProfessionId: "aerospace_engineer", colorHex: "0369a1" },
  telecom_digital_infrastructure: { categoryLabel: "Telecom, Fiber & Electronics", defaultProfessionId: "telecom_engineer", colorHex: "0284c7" },
  veterans_military: { categoryLabel: "Defense & Mission Operations", defaultProfessionId: "veteran_ops", colorHex: "1e293b" },
  franchise_networks: { categoryLabel: "Operations & Business Scaling", defaultProfessionId: "operations_director", colorHex: "0f766e" },
}

const MONGO_COLLECTION = "connectln_global_videos"
const META_DOC_ID = "__global_video_sync_meta__"
const SYNC_CADENCE_MS = 15 * 60 * 1000
const MEMORY_TTL_MS = 2 * 60 * 1000

const gGlobal = globalThis as unknown as {
  __connectlnGlobalVideos?: GlobalProfessionVideo[]
  __connectlnGlobalMeta?: GlobalVideoSyncMeta | null
  __connectlnGlobalLoadedAtMs?: number
  __connectlnGlobalSyncInFlight?: Promise<unknown> | null
}

const BLOCKED_CONTENT_RE =
  /\b(prank|fortnite|minecraft|roblox|gaming|gameplay|vlog|unboxing|mukbang|asmr|tiktok compilation|reaction video|celebrity gossip|horoscope|astrology|casino|betting|crypto scam|nsfw|onlyfans|adult|xxx|music video|official audio|lyric video|trailer|open house|france 24|dw español|dw news|al jazeera|bbc news|euronews|député|diffamation|injures publiques|pandillas|soldados|haïti|haití|sénégal|senegal|supreme court|alito|trump|biden|gaza|ukraine|putin|election|protest|assassination|murder|mosca|tempestade|antarctique|explorateurs|ibere|iberêresponde|soccer|football|nba|nfl|celebrity)\b/i

/**
 * Strict ConnectLn Profession Database relevance gate covering all 22 enclaves & 600+ professions
 * (Trades, Engineering, Tech/Cyber, Healthcare, Finance/Business, Legal/Compliance, Aviation,
 * Energy/Solar, Manufacturing/CNC, Science/Lab, Education, Logistics, Culinary, Creative, Agriculture, Real Estate).
 */
const PROFESSION_DB_RELEVANCE_RE =
  /\b(carpent|woodwork|joinery|timber|electri|nec\b|plumb|hvac|weld|machin|cnc|lathe|mill|fabricat|automot|mechanic|engine|powertrain|brake|diesel|construct|civil|structur|architect|building|roof|mason|concrete|framing|crane|lineman|elevator|boiler|sprinkler|trade|apprentice|technician|contractor|tool|cyber|security|zero.?trust|soc\b|cloud|devops|software|program|coding|code|python|javascript|typescript|java\b|rust\b|linux|docker|kubernetes|database|sql\b|api\b|network|firewall|cryptograph|encrypt|ai\b|agent|llm|machine learning|data|algorithm|system|server|web\b|react|next\.js|medic|clinic|doctor|physician|nurs|pharmac|surg|dental|hospital|radiolog|patient|diagnos|health|biotech|lab|biology|chemist|physics|quantum|science|research|cern|nasa|aerospace|aviation|pilot|aircraft|flight|maritime|drone|space|satellite|solar|wind|energy|grid|hvdc|battery|power|utility|environment|manufactur|robot|plc\b|scada|telecom|fiber|rf\b|finance|account|audit|tax\b|bank|invest|capital|supply chain|logistic|freight|warehouse|business|enterprise|leadership|management|strategy|operations|hr\b|sales|marketing|law\b|legal|contract|compliance|rmf\b|nist|stig|cmmc|federal|defense|veteran|military|educat|teach|professor|university|mit\b|stanford|culinary|chef|hospitality|design|ux\b|ui\b|gaffer|lighting|camera|cinema|video production|photog|agricult|farm|real estate|broker|career|profession|certif|license|safety|osha|inspection|maintenance|repair|install|troubleshoot|blueprint|cad\b|bim\b|ingeni|arquitect|medicina|programaci|desarrollo|seguridad|médic|électr|mécanique|informatique|cybersécurité|développ|formation|ingénieur|beruf|technik|medizin|wissenschaft|softwareentwickl)\b/i

const PEERTUBE_META_NOISE_RE =
  /\b(peertube|fediverse|mastodon|pixelfed|lemmy|bye youtube|hello peertube|what is diode|about peertube|privacy:|big tech|surveillance capitalism|tschüss|europäische alternative|usa:|jolla|sailfish|smartphone review|phone review|aaron swartz|connard|politics|election|donald trump|biden|gaza|ukraine|putin|nato|war crime|protest|manifesto|capitalism|activism|podcast|livestream|radio show|stream test|test video|star wars|starwars|minecraft|doom|vtuber|anime|open movie|short film|animated short|trailer|teaser|fan film|moodle|nintendo|snes|gameboy|handheld|retro gaming|bazzite|chromeos|ctrl-alt-rees|model railway|synthesizer|punk console|twitter|render farm|gemini capsule|this week in linux|karaoke|topless|torture garden)\b/i

/**
 * Strictly allowlisted PeerTube instances that match ConnectLn's Content-Security-Policy `frame-src`
 * and permit clean HTTPS iframe embedding without X-Frame-Options blocks.
 */
export const VERIFIED_PEERTUBE_EMBED_HOSTS = new Set<string>([
  "makertube.net",
  "tilvids.com",
  "video.blender.org",
  "diode.zone",
  "spectra.video",
  "framatube.org",
  "peertube.tv",
  "tube.tchncs.de",
  "video.tedomum.net",
  "peertube.cpy.re",
  "tube.kockatoo.org",
  "fediverse.tv",
  "dalek.zone",
  "tube.fdn.fr",
  "peertube.linuxrocks.online",
  "videos.trom.tf",
  "peertube.social",
  "tube.sp-codes.de",
  "peertube.iriseden.eu",
  "video.ploud.fr",
  "tube.aquilenet.fr",
  "tube.p2p.legal",
  "video.antopie.org",
  "tube.nuagelibre.fr",
  "skeptikon.fr",
  "peertube.stream",
  "peer.tube",
  "share.tube",
  "peertube.co.uk",
  "conf.tube",
  "video.fosdem.org",
  "media.ccc.de",
])

const BLOCKED_401_VIMEO_IDS = new Set([
  "24314428",
  "7965429",
  "192243662",
  "4976400",
  "173682496",
  "6900459",
  "46898030",
])

function isAllowedGlobalVideoEmbed(v: Partial<GlobalProfessionVideo> | null | undefined): boolean {
  if (!v || !v.id || !v.title) return false
  if (!isCleanGlobalVideoTitle(v.title, v.creatorName)) return false
  const relevanceHaystack = `${v.title || ""} ${v.description || ""} ${v.creatorName || ""} ${v.creatorHeadline || ""} ${v.categoryLabel || ""}`
  if (BLOCKED_CONTENT_RE.test(relevanceHaystack)) return false
  if (!PROFESSION_DB_RELEVANCE_RE.test(relevanceHaystack)) return false
  // Dailymotion's anonymous geo.dailymotion.com/player.html returns HTTP 403 Forbidden (pure black iframe) without a partner player ID
  if (
    v.sourceProvider === "dailymotion" &&
    !v.directVideoUrl &&
    (!v.embedUrl || /dailymotion\.com/i.test(v.embedUrl))
  ) {
    return false
  }
  if (v.sourceProvider === "vimeo") {
    const extId = String(v.externalId || "").trim()
    if (extId && BLOCKED_401_VIMEO_IDS.has(extId)) return false
  }
  if (v.sourceProvider === "nasa") {
    const t = String(v.title || "").trim()
    if (NASA_RAW_TAPE_TITLE_RE.test(t) || /\bSILENT\b/i.test(t)) return false
  }
  if (v.sourceProvider === "peertube") {
    if (PEERTUBE_META_NOISE_RE.test(`${v.title || ""} ${v.creatorName || ""} ${v.description || ""}`)) {
      return false
    }
    const rawHost = String(v.creatorDomain || "").trim().toLowerCase()
    let embedHost = rawHost
    if (v.embedUrl) {
      try {
        embedHost = new URL(v.embedUrl).hostname.toLowerCase()
      } catch {
        return false
      }
    }
    if (!embedHost) return false
    if (VERIFIED_PEERTUBE_EMBED_HOSTS.has(embedHost)) return true
    if (embedHost.endsWith(".peertube.tv")) return true
    return false
  }
  return true
}

function isCleanGlobalVideoTitle(title: string, creator?: string): boolean {
  const t = String(title || "").trim()
  if (t.length < 8) return false
  if (BLOCKED_CONTENT_RE.test(t)) return false
  if (creator && BLOCKED_CONTENT_RE.test(creator)) return false
  return true
}

function formatSecondsDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0))
  if (safe <= 0) return "06:00"
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const rem = safe % 60
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
  return `${mins}:${String(rem).padStart(2, "0")}`
}

function decodeXmlEntities(raw: string): string {
  return String(raw || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function classifyEnclaveFromText(text: string, fallback = "trades_construction"): string {
  const s = String(text || "").toLowerCase()
  if (/\b(carpent\w*|woodwork\w*|woodturn\w*|joinery|cabinet\w*|plumb\w*|pipefit\w*|electric\w*|wiring|switchgear|hvac|refrigerat\w*|appliance\w*|repairman|repairing|repair\b|roofing|roofer|masonry|bricklay\w*|tiling|drywall|framing|construction|locksmith|handyman|timber|lumber|sawmill|hand plane|workbench|router table|mortise|tenon|saw rack|woodshop|doveta\w*|carpinter\w*|menuiser\w*|marcenar\w*|tischler\w*|falegnam\w*|timmer\w*|stolar\w*|столяр\w*|marangoz\w*|النجار|木工|大工|목공|nghề mộc|งานไม้|pertukangan|seremala)/.test(s)) {
    return "trades_construction"
  }
  if (/\b(medicine|medical|nurse|nursing|surgery|surgical|surgeon|clinical|anatomy|physiology|hospital|pharma\w*|dental|dentist|doctor|physician|patient care|cardiology|neurology|radiology|biomed\w*|salud|medec\w*|enferm\w*|medizin|الطب|医学|看護|의학|간호|kedokteran|afya)/.test(s)) {
    return "healthcare_medicine"
  }
  if (/\b(cybersecur\w*|infosec|pentest\w*|penetration test\w*|zero.?trust|firewall|soc\b|cryptograph\w*|ransomware|malware|vulnerabilit\w*|appsec|devsecops|encryption|ssh\b|wireguard|cibersegur\w*|cybersecur\w*|الامن السيبراني)/.test(s)) {
    return "tech_cybersecurity"
  }
  if (/\b(software engineer\w*|program(ming|mer)|coding|python|javascript|typescript|rust\b|golang|c\+\+|react\b|devops|docker|kubernetes|linux kernel|sysadmin|database|postgresql|sql\b|cloud architect\w*|algorithm\w*|machine learning|neural network|artificial intelligence|git\b|compiler|firmware|web development|desarrollo|programm\w*|informatik|البرمج|编程|プログラミング|프로그래밍|lập trình|pemrograman)/.test(s)) {
    return "tech_software"
  }
  if (/\b(nasa|aerospace|aviation|aircraft|avionics|rocket|orbital|spaceflight|spacecraft|maritime|shipbuild\w*|propulsion|jet engine|pilot|satellite|telemetry)/.test(s)) {
    return "aviation_aerospace_maritime"
  }
  if (/\b(automotive|car mechanic|auto mechanic|auto repair|engine repair|engine rebuild|diesel|brake\w*|transmission|powertrain|ev battery|alternator|carburetor|suspension|obd2|motorcycle repair|mecanica|automot\w*|kfz|자동차|自動車整備|автомехан)/.test(s)) {
    return "automotive_mechanics"
  }
  if (/\b(cnc\b|machin(ing|ist|e shop)|weld(ing|er|s)?|lathe|milling|metalwork\w*|metallurg\w*|blacksmith\w*|forging|foundry|sheet metal|3d print\w*|additive manufact\w*|robotic\w*|factory|manufactur\w*|industrial|soldad\w*|usinag\w*|schweiss\w*|сварк\w*|数控|溶接|용접)/.test(s)) {
    return "manufacturing_industrial"
  }
  if (/\b(solar\b|photovolta\w*|wind turbine|nuclear power|power grid|substation|battery storage|renewable energy|geothermal|hydroelectric|microgrid|inverter|energietransitie|الطاقة الشمسية|光伏)/.test(s)) {
    return "energy_utilities_environment"
  }
  if (/\b(farm(ing|er)?|agricult\w*|soil\b|crop\w*|agronom\w*|livestock|hydropon\w*|aquapon\w*|permacult\w*|beekeep\w*|forestry|silvicult\w*|irrigation|orchard|greenhouse|kilimo|pertanian|nông nghiệp|الزراع)/.test(s)) {
    return "agriculture_natural_resources"
  }
  if (/\b(physics|chemistry|biology|microbiolog\w*|laboratory|microscop\w*|quantum|molecule|materials science|genome|spectrom\w*|telescope|astronomy|geology|fisica|quimica|physik|物理|化学)/.test(s)) {
    return "science_laboratory_research"
  }
  if (/\b(finance|financial|account(ing|ant)|bookkeep\w*|econom(ics|y)|audit(ing)?|taxation|banking|cpa\b|valuation|balance sheet|finanz\w*|contabil\w*|المحاسب|경제)/.test(s)) {
    return "finance_accounting"
  }
  if (/\b(constitutional law|contract law|legal|courtroom|attorney|lawyer|litigation|regulatory|patent law|derecho|droit|jurid\w*)/.test(s)) {
    return "law_gov_defense"
  }
  if (/\b(chef|culinar\w*|baking|baker|pastry|butcher\w*|sourdough|knife skills|hospitality|restaurant kitchen|cocina|cuisine|gastronom\w*|cucina|料理|요리|烹饪)/.test(s)) {
    return "culinary_hospitality_events"
  }
  if (/\b(architect(ure|ural)?|cad\b|freecad|kicad|blender\b|industrial design|interior design|cinematograph\w*|color grading|sound design|audio engineer\w*|typography|ux design|ui design|3d model\w*|hardsurface|diseno)/.test(s)) {
    return "creative_media_arts"
  }
  if (/\b(telecom\w*|fiber optic|5g\b|antenna|circuit|pcb\b|solder(ing)?|oscilloscope|multimeter|microcontroller|arduino|esp32|raspberry pi|transistor|capacitor|power supply|electronics\b|teardown|radio frequency|ham radio|amateur radio|deep space network|transformer)/.test(s)) {
    return "telecom_digital_infrastructure"
  }
  if (/\b(firefight\w*|emergency response|paramedic|emt\b|osha\b|workplace safety|search and rescue|first aid|cpr\b|hazmat)/.test(s)) {
    return "community_civic_security"
  }
  if (/\b(barber\w*|tailor\w*|sewing|patternmaking|leathercraft|leatherwork|upholster\w*|physical therapy|physiotherap\w*|ergonomic\w*|weaving|loom|knit(ting)?|pottery|ceramics|bookbinding)/.test(s)) {
    return "personal_services_wellness"
  }
  if (/\b(supply chain|logistics|warehouse|inventory management|small business|procurement|freight)/.test(s)) {
    return "commerce_small_business"
  }
  if (/\b(pedagog\w*|mit ocw|opencourseware|vocational|apprenticeship|trade school|stem education|curriculum design|instructional design|university lecture)/.test(s)) {
    return "education_workforce"
  }
  return fallback
}

function resolveLangMeta(code: string, sampleText?: string): GlobalLanguageSpec {
  const clean = String(code || "").trim().toLowerCase().split(/[-_]/)[0]
  if (clean && LANGUAGE_MAP.has(clean)) {
    return LANGUAGE_MAP.get(clean)!
  }
  if (sampleText) {
    const detected = detectNonEnglishLanguageFromText(sampleText)
    if (detected && LANGUAGE_MAP.has(detected)) {
      return LANGUAGE_MAP.get(detected)!
    }
  }
  return LANGUAGE_MAP.get("en")!
}

function buildHashtags(enclaveId: string, provider: GlobalVideoSourceProvider, langCode: string): string[] {
  const meta = ENCLAVE_META[enclaveId] || ENCLAVE_META.trades_construction
  const cleanCat = meta.categoryLabel.replace(/[^a-zA-Z0-9]+/g, "").slice(0, 24)
  const provTag = GLOBAL_VIDEO_SOURCE_META[provider].shortLabel.replace(/[^a-zA-Z0-9]+/g, "")
  return Array.from(
    new Set([
      cleanCat ? `#${cleanCat}` : "#Profession",
      `#${provTag}`,
      `#Lang_${langCode.toUpperCase()}`,
      "#GlobalConnectLn",
    ])
  )
}

// =====================================================================
// ADAPTER 1: DAILYMOTION GLOBAL MULTILINGUAL REST API
// =====================================================================
async function pullDailymotionGlobal(params: {
  languages: string[]
  enclaves: string[]
  maxPerQuery: number
}): Promise<GlobalProfessionVideo[]> {
  const tasks: Array<{ lang: GlobalLanguageSpec; enclaveId: string; query: string }> = []
  for (const langCode of params.languages) {
    const lang = resolveLangMeta(langCode)
    for (const enclaveId of params.enclaves) {
      const q = lang.queriesByEnclave[enclaveId] || lang.defaultQuery
      tasks.push({ lang, enclaveId, query: q })
    }
  }

  // Cap concurrent requests to keep serverless response fast
  const selectedTasks = tasks.slice(0, 14)
  const results = await Promise.allSettled(
    selectedTasks.map(async ({ lang, enclaveId, query }) => {
      const url = `https://api.dailymotion.com/videos?search=${encodeURIComponent(query)}&languages=${encodeURIComponent(lang.code)}&fields=id,title,description,owner.screenname,thumbnail_480_url,duration,allow_embed,private,language,country,views_total,created_time&limit=${Math.max(4, params.maxPerQuery + 3)}&sort=relevance`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4500),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const list: any[] = Array.isArray(json?.list) ? json.list : []
      const out: GlobalProfessionVideo[] = []

      for (const v of list) {
        if (out.length >= params.maxPerQuery) break
        const id = String(v?.id || "").trim()
        const title = decodeXmlEntities(String(v?.title || "")).slice(0, 130)
        const dur = Number(v?.duration || 0)
        const thumb = String(v?.thumbnail_480_url || "").trim()
        const creator = String(v?.["owner.screenname"] || "Dailymotion Creator").trim()
        if (v?.allow_embed !== true || v?.private === true) continue
        if (!id || !title || dur < 60 || !thumb || !isCleanGlobalVideoTitle(title, creator)) continue

        const actualLang = resolveLangMeta(String(v?.language || lang.code), title)
        const resolvedEnclave = classifyEnclaveFromText(`${title} ${v?.description || ""}`, enclaveId)
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.trades_construction
        const createdSec = Number(v?.created_time || 0)
        const pubIso = createdSec > 0 ? new Date(createdSec * 1000).toISOString() : new Date().toISOString()
        const descClean = decodeXmlEntities(String(v?.description || "")).slice(0, 260)

        out.push({
          id: `gvid_dm_${id}`,
          sourceProvider: "dailymotion",
          sourceLabel: `Dailymotion · ${actualLang.label}`,
          externalId: id,
          title,
          description:
            descClean ||
            `${encMeta.categoryLabel} session in ${actualLang.name} (${actualLang.nativeName}) by ${creator} via Dailymotion Global.`,
          creatorName: creator,
          creatorHeadline: `${encMeta.categoryLabel} · ${actualLang.label} · Dailymotion`,
          creatorDomain: "dailymotion.com",
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: actualLang.code,
          sourceLanguageLabel: actualLang.label,
          countryOrRegion: String(v?.country || actualLang.region),
          embedUrl: `https://geo.dailymotion.com/player.html?video=${encodeURIComponent(id)}`,
          sourceVideoUrl: `https://www.dailymotion.com/video/${encodeURIComponent(id)}`,
          thumbnailUrl: thumb.replace(/^http:\/\//i, "https://"),
          duration: formatSecondsDuration(dur),
          licenseLabel: GLOBAL_VIDEO_SOURCE_META.dailymotion.licenseDefault,
          publishedAtIso: pubIso,
          syncedAtMs: Date.now(),
          viewsCount: Math.max(150, Number(v?.views_total || 420)),
          hashtags: buildHashtags(resolvedEnclave, "dailymotion", actualLang.code),
        })
      }
      return out
    })
  )

  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
}

// =====================================================================
// ADAPTER 2: PEERTUBE FEDERATED WORLD NETWORK (SEPIASEARCH INDEX)
// =====================================================================
async function pullPeerTubeFederatedGlobal(params: {
  languages: string[]
  enclaves: string[]
  maxPerQuery: number
}): Promise<GlobalProfessionVideo[]> {
  const tasks: Array<{ lang: GlobalLanguageSpec; enclaveId: string; query: string }> = []
  for (const langCode of params.languages) {
    const lang = resolveLangMeta(langCode)
    for (const enclaveId of params.enclaves) {
      const q = lang.queriesByEnclave[enclaveId] || lang.defaultQuery
      // Use the first 2 keywords so SepiaSearch returns rich federated hits
      const shortQ = q.split(/\s+/).slice(0, 2).join(" ")
      tasks.push({ lang, enclaveId, query: shortQ })
    }
  }

  const selectedTasks = tasks.slice(0, 12)
  const results = await Promise.allSettled(
    selectedTasks.map(async ({ lang, enclaveId, query }) => {
      const url = `https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(query)}&languageOneOf=${encodeURIComponent(lang.code)}&nsfw=false&sort=-views&count=${Math.max(4, params.maxPerQuery + 3)}`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4800),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const list: any[] = Array.isArray(json?.data) ? json.data : []
      const out: GlobalProfessionVideo[] = []

      for (const v of list) {
        if (out.length >= params.maxPerQuery) break
        const uuid = String(v?.shortUUID || v?.uuid || "").trim()
        const title = decodeXmlEntities(String(v?.name || "")).slice(0, 130)
        const dur = Number(v?.duration || 0)
        const host = String(v?.account?.host || v?.channel?.host || "").trim().toLowerCase()
        const embedUrl = String(v?.embedUrl || (host && uuid ? `https://${host}/videos/embed/${uuid}` : "")).trim()
        const watchUrl = String(v?.url || (host && uuid ? `https://${host}/w/${uuid}` : "")).trim()
        const thumbUrl = String(v?.thumbnailUrl || v?.previewUrl || "").trim()
        const creator = String(v?.channel?.displayName || v?.account?.displayName || "PeerTube Educator").trim()
        const catLabel = String(v?.category?.label || "").toLowerCase()
        if (/gaming|entertainment|music|kids|comedy|films/.test(catLabel)) continue
        if (!uuid || !title || !embedUrl.startsWith("https://") || !thumbUrl || dur < 60) continue
        if (!isCleanGlobalVideoTitle(title, creator)) continue
        const descClean = decodeXmlEntities(String(v?.description || "")).slice(0, 260)
        if (PEERTUBE_META_NOISE_RE.test(`${title} ${creator} ${descClean}`)) continue
        // Enforce strict CSP-allowlisted PeerTube embed hosts so browsers never show a blocked iframe box
        let embedHost = host
        try {
          embedHost = new URL(embedUrl).hostname.toLowerCase()
        } catch {
          continue
        }
        if (!VERIFIED_PEERTUBE_EMBED_HOSTS.has(embedHost) && !embedHost.endsWith(".peertube.tv")) continue

        const actualLang = resolveLangMeta(String(v?.language?.id || lang.code), title)
        // Strict positive ConnectLn profession relevance check — skip any video that doesn't match a ConnectLn profession!
        const resolvedEnclave = classifyEnclaveFromText(`${title} ${descClean} ${creator}`, "")
        if (!resolvedEnclave) continue
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.trades_construction
        const lic = String(v?.licence?.label || GLOBAL_VIDEO_SOURCE_META.peertube.licenseDefault)

        out.push({
          id: `gvid_pt_${uuid}`,
          sourceProvider: "peertube",
          sourceLabel: `PeerTube (${host || "Federated"}) · ${actualLang.label}`,
          externalId: `${host}:${uuid}`,
          title,
          description:
            descClean ||
            `Open federated ${encMeta.categoryLabel} video in ${actualLang.name} published on ${host || "PeerTube"} by ${creator}.`,
          creatorName: creator,
          creatorHeadline: `${encMeta.categoryLabel} · ${host || "PeerTube"} · ${actualLang.label}`,
          creatorDomain: host || "sepiasearch.org",
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: actualLang.code,
          sourceLanguageLabel: actualLang.label,
          countryOrRegion: actualLang.region,
          embedUrl,
          sourceVideoUrl: watchUrl || embedUrl,
          thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
          duration: formatSecondsDuration(dur),
          licenseLabel: lic,
          publishedAtIso: String(v?.publishedAt || v?.createdAt || new Date().toISOString()),
          syncedAtMs: Date.now(),
          viewsCount: Math.max(120, Number(v?.views || 320)),
          hashtags: buildHashtags(resolvedEnclave, "peertube", actualLang.code),
        })
      }
      return out
    })
  )

  return results.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
}

// =====================================================================
// ADAPTER 2B: PRECISION CONNECTLN PROFESSION PEERTUBE HARVESTER
// (SepiaSearch Relevance-Matched Across All ConnectLn Professions —
// MakerTube, Diode.zone, Blender, TCHNCs, FramaTube, Tedomum, Share.tube
// Strictly Title-Validated to ConnectLn Professions, Zero YouTube!)
// =====================================================================
const PEERTUBE_CONNECTLN_PROFESSION_QUERIES: string[] = [
  "repairing",
  "appliance repair",
  "woodworking",
  "carpentry",
  "welding",
  "lathe",
  "cnc machining",
  "soldering",
  "pcb design",
  "electronics repair",
  "solar pv",
  "freecad",
  "kicad",
  "blender tutorial",
  "blacksmithing",
  "chemistry",
  "physics",
  "anatomy",
  "rust programming",
  "python tutorial",
  "docker",
  "cybersecurity",
  "permaculture",
  "sourdough",
  "sewing",
  "accounting",
]

async function pullDirectPeerTubeNodesGlobal(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const settled = await Promise.allSettled(
    PEERTUBE_CONNECTLN_PROFESSION_QUERIES.map(async (q) => {
      const url = `https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}&nsfw=false&sort=-match&count=15`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(5500),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const list: any[] = Array.isArray(json?.data) ? json.data : []
      const out: GlobalProfessionVideo[] = []

      for (const v of list) {
        const uuid = String(v?.shortUUID || v?.uuid || "").trim()
        const title = decodeXmlEntities(String(v?.name || "")).slice(0, 130)
        const dur = Number(v?.duration || 0)
        const host = String(v?.account?.host || v?.channel?.host || "").trim().toLowerCase()
        const embedUrl = String(v?.embedUrl || (host && uuid ? `https://${host}/videos/embed/${uuid}` : "")).trim()
        const watchUrl = String(v?.url || (host && uuid ? `https://${host}/w/${uuid}` : "")).trim()
        const thumbUrl = String(v?.thumbnailUrl || v?.previewUrl || "").trim()
        const creator = String(v?.channel?.displayName || v?.account?.displayName || "PeerTube Practitioner").trim()
        const catLabel = String(v?.category?.label || "").toLowerCase()
        if (/gaming|entertainment|music|kids|comedy|films|news|activism/.test(catLabel)) continue
        if (!uuid || !title || !embedUrl.startsWith("https://") || !thumbUrl || dur < 60 || dur > 5400) continue
        if (!isCleanGlobalVideoTitle(title, creator)) continue

        let embedHost = host
        try {
          embedHost = new URL(embedUrl).hostname.toLowerCase()
        } catch {
          continue
        }
        if (!VERIFIED_PEERTUBE_EMBED_HOSTS.has(embedHost) && !embedHost.endsWith(".peertube.tv")) continue

        const descClean = decodeXmlEntities(String(v?.description || v?.truncatedDescription || "")).slice(0, 260)
        if (PEERTUBE_META_NOISE_RE.test(`${title} ${creator} ${descClean}`)) continue

        // Strict positive TITLE-LEVEL ConnectLn profession relevance gate — zero off-topic noise!
        const resolvedEnclave = classifyEnclaveFromText(title, "")
        if (!resolvedEnclave) continue
        if (params.enclaves && params.enclaves.length > 0 && !params.enclaves.includes(resolvedEnclave)) {
          continue
        }

        const actualLang = resolveLangMeta(String(v?.language?.id || "en"), `${title} ${descClean}`)
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.trades_construction
        const lic = String(v?.licence?.label || GLOBAL_VIDEO_SOURCE_META.peertube.licenseDefault)

        out.push({
          id: `gvid_pt_${uuid}`,
          sourceProvider: "peertube",
          sourceLabel: `PeerTube (${embedHost}) · ${actualLang.label}`,
          externalId: `${embedHost}:${uuid}`,
          title,
          description:
            descClean ||
            `Hands-on ${encMeta.categoryLabel} video published on ${embedHost} by ${creator}.`,
          creatorName: creator,
          creatorHeadline: `${encMeta.categoryLabel} · ${embedHost}`,
          creatorDomain: embedHost,
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: actualLang.code,
          sourceLanguageLabel: actualLang.label,
          countryOrRegion: actualLang.region,
          embedUrl,
          sourceVideoUrl: watchUrl || embedUrl,
          thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
          duration: formatSecondsDuration(dur),
          licenseLabel: lic,
          publishedAtIso: String(v?.publishedAt || v?.createdAt || new Date().toISOString()),
          syncedAtMs: Date.now(),
          viewsCount: Math.max(150, Number(v?.views || 420)),
          hashtags: buildHashtags(resolvedEnclave, "peertube", actualLang.code),
        })
      }
      return out
    })
  )

  // Deduplicate and cap max 5 videos per creator so one channel never dominates the feed
  const deduped = dedupeGlobalVideos(
    settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  )
  const creatorCounts = new Map<string, number>()
  const balanced: GlobalProfessionVideo[] = []
  for (const item of deduped) {
    const key = `${item.creatorDomain}::${item.creatorName.toLowerCase()}`
    const n = creatorCounts.get(key) || 0
    if (n >= 5) continue
    creatorCounts.set(key, n + 1)
    balanced.push(item)
    if (balanced.length >= params.maxTotal) break
  }
  return balanced
}

// =====================================================================
// ADAPTER 3: NASA IMAGES & VIDEO LIBRARY PUBLIC DOMAIN API
// (100% Direct HTML5 MP4s — Parallelized Asset Resolution for <1.5s
//  Harvest Across Engineering, Heavy Fab, Welding, Medical, Power Grids,
//  Cleanroom Labs, Telecom, Aviation, Agriculture & Construction!)
// =====================================================================
const NASA_PROFESSION_QUERIES: Array<{ q: string; enclaveId: string }> = [
  { q: "aerospace propulsion engineering", enclaveId: "aviation_aerospace_maritime" },
  { q: "rocket assembly crane vertical building", enclaveId: "trades_construction" },
  { q: "welding fabrication manufacturing assembly", enclaveId: "manufacturing_industrial" },
  { q: "robotics machining testing engineer", enclaveId: "manufacturing_industrial" },
  { q: "cleanroom technician optics instrumentation", enclaveId: "science_laboratory_research" },
  { q: "human health space medicine research", enclaveId: "healthcare_medicine" },
  { q: "biomedical physiology flight surgeon medical", enclaveId: "healthcare_medicine" },
  { q: "solar array electrical power testing", enclaveId: "energy_utilities_environment" },
  { q: "earth climate solar energy science", enclaveId: "energy_utilities_environment" },
  { q: "deep space network communications antenna", enclaveId: "telecom_digital_infrastructure" },
  { q: "flight software simulation mission control", enclaveId: "tech_software" },
  { q: "laboratory materials chemistry experiment", enclaveId: "science_laboratory_research" },
  { q: "wind tunnel structural test engineering", enclaveId: "aviation_aerospace_maritime" },
  { q: "electric aircraft x-57 avionics flight", enclaveId: "aviation_aerospace_maritime" },
  { q: "propulsion engine hot fire test", enclaveId: "manufacturing_industrial" },
  { q: "agriculture earth observation farming", enclaveId: "agriculture_natural_resources" },
]

const NASA_RAW_TAPE_TITLE_RE =
  /^(KSC|JSC|GSFC|JPL|HQ|AFRC|ARC|GRC|LARC|MSFC|SSC|DFRC|WFF)[-_]\d{2}[-_][A-Z]+[-_]\d+$/i

async function pullNasaPublicVideos(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const pool =
    params.enclaves && params.enclaves.length > 0
      ? NASA_PROFESSION_QUERIES.filter((x) => params.enclaves!.includes(x.enclaveId))
      : NASA_PROFESSION_QUERIES
  const picks = (pool.length > 0 ? pool : NASA_PROFESSION_QUERIES).slice(0, 16)

  const settled = await Promise.allSettled(
    picks.map(async ({ q, enclaveId }) => {
      const res = await fetch(
        `https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=video&page_size=8`,
        {
          headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
          signal: AbortSignal.timeout(5500),
          cache: "no-store",
        }
      )
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const items: any[] = Array.isArray(json?.collection?.items) ? json.collection.items : []

      // Resolve all asset.json manifests IN PARALLEL (6x faster than serial!)
      const resolvedItems = await Promise.allSettled(
        items.slice(0, 6).map(async (item) => {
          const meta = item?.data?.[0]
          const nasaId = String(meta?.nasa_id || "").trim()
          const title = decodeXmlEntities(String(meta?.title || "")).slice(0, 130)
          const thumbLink = (item?.links || []).find((l: any) => l?.rel === "preview")?.href
          if (!nasaId || !title || !item?.href || !thumbLink) return null
          if (!isCleanGlobalVideoTitle(title, "NASA")) return null
          // Skip cryptic unlabelled raw tape IDs & silent stock reels
          if (NASA_RAW_TAPE_TITLE_RE.test(title) || /\bSILENT\b/i.test(title)) return null

          const assetRes = await fetch(String(item.href).replace(/^http:\/\//i, "https://"), {
            signal: AbortSignal.timeout(3800),
            cache: "no-store",
          }).catch(() => null)
          if (!assetRes?.ok) return null
          const assets: string[] = await assetRes.json().catch(() => [])
          if (!Array.isArray(assets)) return null
          const mp4Raw =
            assets.find((u) => typeof u === "string" && /~medium\.mp4$/i.test(u)) ||
            assets.find((u) => typeof u === "string" && /~small\.mp4$/i.test(u)) ||
            assets.find((u) => typeof u === "string" && /~mobile\.mp4$/i.test(u)) ||
            assets.find((u) => typeof u === "string" && /\.mp4$/i.test(u))
          if (!mp4Raw) return null

          const directMp4 = encodeURI(mp4Raw.replace(/^http:\/\//i, "https://"))
          const encMeta = ENCLAVE_META[enclaveId] || ENCLAVE_META.aviation_aerospace_maritime
          const descClean = decodeXmlEntities(String(meta?.description || "")).slice(0, 260)
          const center = String(meta?.center || "NASA")

          const video: GlobalProfessionVideo = {
            id: `gvid_nasa_${nasaId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 56)}`,
            sourceProvider: "nasa",
            sourceLabel: `NASA Public Domain (${center})`,
            externalId: nasaId,
            title,
            description: descClean || `Official NASA Public Domain ${encMeta.categoryLabel} briefing from ${center}.`,
            creatorName: `NASA · ${center}`,
            creatorHeadline: `${encMeta.categoryLabel} · Official NASA Public Domain Video`,
            creatorDomain: "images.nasa.gov",
            enclaveId,
            professionId: encMeta.defaultProfessionId,
            categoryLabel: encMeta.categoryLabel,
            sourceLanguage: "en",
            sourceLanguageLabel: "🇺🇸 English",
            countryOrRegion: "Global / USA",
            directVideoUrl: directMp4,
            sourceVideoUrl: `https://images.nasa.gov/details/${encodeURIComponent(nasaId)}`,
            thumbnailUrl: encodeURI(String(thumbLink).replace(/^http:\/\//i, "https://")),
            duration: "04:30",
            licenseLabel: GLOBAL_VIDEO_SOURCE_META.nasa.licenseDefault,
            publishedAtIso: String(meta?.date_created || new Date().toISOString()),
            syncedAtMs: Date.now(),
            viewsCount: 2450,
            hashtags: buildHashtags(enclaveId, "nasa", "en"),
          }
          return video
        })
      )

      return resolvedItems
        .map((r) => (r.status === "fulfilled" ? r.value : null))
        .filter((v): v is GlobalProfessionVideo => Boolean(v))
    })
  )

  return dedupeGlobalVideos(
    settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  ).slice(0, params.maxTotal)
}

// =====================================================================
// ADAPTER 4: WIKIMEDIA COMMONS OPEN EDUCATIONAL VIDEO API
// =====================================================================
const WIKIMEDIA_QUERIES: Array<{ q: string; enclaveId: string; langCode?: string }> = [
  { q: "filetype:video surgery medical anatomy", enclaveId: "healthcare_medicine" },
  { q: "filetype:video cardiology nursing clinical hospital", enclaveId: "healthcare_medicine" },
  { q: "filetype:video carpentry woodworking craft", enclaveId: "trades_construction" },
  { q: "filetype:video electrical electronics circuit", enclaveId: "telecom_digital_infrastructure" },
  { q: "filetype:video mechanical engineering physics", enclaveId: "science_laboratory_research" },
  { q: "filetype:video agriculture farming harvest", enclaveId: "agriculture_natural_resources" },
  { q: "filetype:video welding machining metallurgy", enclaveId: "manufacturing_industrial" },
  { q: "filetype:video robotics cnc factory", enclaveId: "manufacturing_industrial" },
  { q: "filetype:video solar turbine renewable energy", enclaveId: "energy_utilities_environment" },
  { q: "filetype:video architecture bridge construction", enclaveId: "trades_construction" },
  { q: "filetype:video engine automotive turbine", enclaveId: "automotive_mechanics" },
  { q: "filetype:video aviation aircraft wind tunnel", enclaveId: "aviation_aerospace_maritime" },
  { q: "filetype:video chemistry laboratory microscope", enclaveId: "science_laboratory_research" },
  { q: "filetype:video sewing weaving pottery leathercraft", enclaveId: "personal_services_wellness" },
]

async function pullWikimediaCommonsVideos(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const pool =
    params.enclaves && params.enclaves.length > 0
      ? WIKIMEDIA_QUERIES.filter((x) => params.enclaves!.includes(x.enclaveId))
      : WIKIMEDIA_QUERIES
  const picks = (pool.length > 0 ? pool : WIKIMEDIA_QUERIES).slice(0, 12)

  const settled = await Promise.allSettled(
    picks.map(async ({ q, enclaveId }) => {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(q)}&gsrlimit=8&prop=videoinfo&viprop=url|size|mime|extmetadata&viurlwidth=640&format=json`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const pages = json?.query?.pages ? Object.values(json.query.pages) : []
      const out: GlobalProfessionVideo[] = []

      for (const page of pages as any[]) {
        if (out.length >= 4) break
        const vi = page?.videoinfo?.[0]
        const rawUrl = String(vi?.url || "").trim()
        const thumbUrl = String(vi?.thumburl || "").trim()
        const mime = String(vi?.mime || "").toLowerCase()
        const dur = Number(vi?.duration || 0)
        if (!rawUrl || !thumbUrl || dur < 15) continue
        if (!mime.includes("webm") && !mime.includes("mp4")) continue

        const fileTitle = String(page?.title || "")
          .replace(/^File:/i, "")
          .replace(/\.(webm|mp4|ogv)$/i, "")
          .replace(/_/g, " ")
          .trim()
        if (!isCleanGlobalVideoTitle(fileTitle)) continue

        const ext = vi?.extmetadata || {}
        const artist = decodeXmlEntities(String(ext?.Artist?.value || "Wikimedia Commons Contributor")).slice(0, 64)
        const license = decodeXmlEntities(String(ext?.LicenseShortName?.value || "CC-BY / Open License")).slice(0, 60)
        const desc = decodeXmlEntities(String(ext?.ImageDescription?.value || "")).slice(0, 260)
        if (PEERTUBE_META_NOISE_RE.test(`${fileTitle} ${desc}`)) continue
        const langMeta = resolveLangMeta(detectNonEnglishLanguageFromText(`${fileTitle} ${desc}`) || "en")
        const resolvedEnclave = classifyEnclaveFromText(`${fileTitle} ${desc}`, "")
        if (!resolvedEnclave) continue
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.science_laboratory_research
        const pageId = String(page?.pageid || fileTitle.slice(0, 24).replace(/[^a-zA-Z0-9]/g, "_"))

        out.push({
          id: `gvid_wm_${pageId}`,
          sourceProvider: "wikimedia",
          sourceLabel: `Wikimedia Commons · ${license}`,
          externalId: pageId,
          title: fileTitle.slice(0, 125),
          description: desc || `Open-licensed Wikimedia Commons ${encMeta.categoryLabel} demonstration (${license}).`,
          creatorName: artist || "Wikimedia Commons Contributor",
          creatorHeadline: `${encMeta.categoryLabel} · Wikimedia Commons (${license})`,
          creatorDomain: "commons.wikimedia.org",
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: langMeta.code,
          sourceLanguageLabel: langMeta.label,
          countryOrRegion: langMeta.region,
          directVideoUrl: rawUrl.replace(/^http:\/\//i, "https://"),
          sourceVideoUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(String(page?.title || ""))}`,
          thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
          duration: formatSecondsDuration(dur),
          licenseLabel: `Wikimedia Commons · ${license}`,
          publishedAtIso: new Date().toISOString(),
          syncedAtMs: Date.now(),
          viewsCount: 680,
          hashtags: buildHashtags(resolvedEnclave, "wikimedia", langMeta.code),
        })
      }
      return out
    })
  )

  return dedupeGlobalVideos(
    settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  ).slice(0, params.maxTotal)
}

// =====================================================================
// ADAPTER 5: INTERNET ARCHIVE OPEN EDUCATION, U.S. GOV (NOAA/NIST/NIH/DOE)
// & MIT OCW DIRECT MP4 COLLECTIONS (Parallelized Metadata Resolution!)
// =====================================================================
const ARCHIVE_QUERIES: Array<{ q: string; enclaveId: string; langCode: string }> = [
  { q: 'collection:mit_ocw AND mediatype:movies AND format:"MPEG4" AND (subject:"computer science" OR title:programming OR title:algorithms)', enclaveId: "tech_software", langCode: "en" },
  { q: 'collection:mit_ocw AND mediatype:movies AND format:"MPEG4" AND (title:circuits OR title:electronics OR title:electricity OR title:signals)', enclaveId: "telecom_digital_infrastructure", langCode: "en" },
  { q: 'collection:mit_ocw AND mediatype:movies AND format:"MPEG4" AND (title:healthcare OR title:biology OR title:medicine OR title:chemistry)', enclaveId: "healthcare_medicine", langCode: "en" },
  { q: 'collection:mit_ocw AND mediatype:movies AND format:"MPEG4" AND (title:physics OR title:mechanics OR title:engineering OR title:materials)', enclaveId: "science_laboratory_research", langCode: "en" },
  { q: 'collection:mit_ocw AND mediatype:movies AND format:"MPEG4" AND (title:finance OR title:economics OR title:management)', enclaveId: "finance_accounting", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND creator:"NOAA" AND year:[2018 TO 2026]', enclaveId: "energy_utilities_environment", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND (subject:"solar energy" OR subject:"wind turbine" OR subject:"power grid" OR creator:"Department of Energy") AND year:[2014 TO 2026]', enclaveId: "energy_utilities_environment", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND (subject:carpentry OR subject:woodworking OR subject:electricity OR subject:plumbing)', enclaveId: "trades_construction", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND (subject:welding OR subject:machining OR subject:electronics OR subject:automotive)', enclaveId: "manufacturing_industrial", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND (subject:architecture OR subject:"civil engineering" OR subject:construction)', enclaveId: "trades_construction", langCode: "en" },
  { q: 'mediatype:movies AND format:"MPEG4" AND (subject:law OR subject:finance OR subject:economics)', enclaveId: "finance_accounting", langCode: "en" },
]

async function pullInternetArchiveGlobal(params: {
  languages?: string[]
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  let picks = ARCHIVE_QUERIES
  if (params.enclaves && params.enclaves.length > 0) {
    const encMatched = ARCHIVE_QUERIES.filter((x) => params.enclaves!.includes(x.enclaveId))
    if (encMatched.length > 0) picks = encMatched
  }
  const chosen = picks.slice(0, 11)

  const settled = await Promise.allSettled(
    chosen.map(async ({ q, enclaveId, langCode }) => {
      const res = await fetch(
        `https://archive.org/advancedsearch.php?q=${encodeURIComponent(q)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=description&fl[]=language&sort[]=downloads+desc&rows=8&page=1&output=json`,
        {
          headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
          signal: AbortSignal.timeout(5500),
          cache: "no-store",
        }
      )
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const docs: any[] = Array.isArray(json?.response?.docs) ? json.response.docs : []

      // Resolve Archive.org metadata IN PARALLEL for fast direct MP4 discovery
      const resolvedDocs = await Promise.allSettled(
        docs.slice(0, 5).map(async (d) => {
          const ident = String(d?.identifier || "").trim()
          const title = decodeXmlEntities(String(d?.title || ident)).slice(0, 125)
          if (!ident || !isCleanGlobalVideoTitle(title)) return null
          // Skip scraped YouTube mirrors and TV series rips
          if (/^youtube-/i.test(ident) || /\b(bbc|mkv|subtitles|complete series|the crown)\b/i.test(title)) return null

          const rawDesc = Array.isArray(d?.description) ? String(d.description[0] || "") : String(d?.description || "")
          const cleanDesc = decodeXmlEntities(rawDesc).slice(0, 260)
          if (PEERTUBE_META_NOISE_RE.test(`${title} ${cleanDesc}`)) return null

          const creator = decodeXmlEntities(String(d?.creator || "Internet Archive Open Education")).slice(0, 80)
          const isOfficialOrg = /\b(mit|noaa|nasa|nist|nih|cdc|department of energy|stanford|yale)\b/i.test(
            `${creator} ${title}`
          )
          const resolvedEnclave = classifyEnclaveFromText(
            `${title} ${cleanDesc}`,
            isOfficialOrg ? enclaveId : ""
          )
          if (!resolvedEnclave) return null

          const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(ident)}`, {
            signal: AbortSignal.timeout(3800),
            cache: "no-store",
          }).catch(() => null)
          if (!metaRes?.ok) return null
          const metaJson: any = await metaRes.json().catch(() => null)
          const files: any[] = Array.isArray(metaJson?.files) ? metaJson.files : []
          const mp4 = files.find(
            (f) =>
              String(f?.name || "").toLowerCase().endsWith(".mp4") &&
              !/\.ia\.mp4$/i.test(String(f?.name || ""))
          ) || files.find((f) => String(f?.name || "").toLowerCase().endsWith(".mp4"))
          if (!mp4?.name) return null

          const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.education_workforce
          const langMeta = resolveLangMeta(langCode, `${title} ${cleanDesc}`)

          const video: GlobalProfessionVideo = {
            id: `gvid_ia_${ident.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 56)}`,
            sourceProvider: "archive_org",
            sourceLabel: `Internet Archive · ${langMeta.label}`,
            externalId: ident,
            title,
            description: cleanDesc || `Open-licensed ${encMeta.categoryLabel} educational lecture archived on Internet Archive.`,
            creatorName: creator,
            creatorHeadline: `${encMeta.categoryLabel} · Internet Archive Open Media`,
            creatorDomain: "archive.org",
            enclaveId: resolvedEnclave,
            professionId: encMeta.defaultProfessionId,
            categoryLabel: encMeta.categoryLabel,
            sourceLanguage: langMeta.code,
            sourceLanguageLabel: langMeta.label,
            countryOrRegion: langMeta.region,
            directVideoUrl: `https://archive.org/download/${encodeURIComponent(ident)}/${encodeURIComponent(String(mp4.name))}`,
            embedUrl: `https://archive.org/embed/${encodeURIComponent(ident)}`,
            sourceVideoUrl: `https://archive.org/details/${encodeURIComponent(ident)}`,
            thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(ident)}`,
            duration: "14:00",
            licenseLabel: GLOBAL_VIDEO_SOURCE_META.archive_org.licenseDefault,
            publishedAtIso: new Date().toISOString(),
            syncedAtMs: Date.now(),
            viewsCount: 1650,
            hashtags: buildHashtags(resolvedEnclave, "archive_org", langMeta.code),
          }
          return video
        })
      )

      return resolvedDocs
        .map((r) => (r.status === "fulfilled" ? r.value : null))
        .filter((v): v is GlobalProfessionVideo => Boolean(v))
    })
  )

  return dedupeGlobalVideos(
    settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  ).slice(0, params.maxTotal)
}

// =====================================================================
// ADAPTER 5B: FILTERED VIBELOOP NATIVE CREATOR MP4 AUTO-SYNC
// (Auto-pulls genuine native .MP4 creator, studio, culinary, tech &
//  aerospace videos from https://noctis.social/api/v1/feed — ZERO
//  YouTube links, ZERO dark slideshow cards, ZERO webcam tests, ZERO
//  cartoons/movies, strictly matched to ConnectLn professions!)
// =====================================================================
const VIBELOOP_SYNC_QUERIES = [
  "",
  "NASA",
  "studio",
  "tech",
  "ai",
  "science",
  "engineering",
  "culinary",
  "chef",
  "coffee",
  "business",
  "career",
]

const VIBELOOP_NON_PROFESSION_RE =
  /\b(full movie|animated comedy|scifi action film|cyberpunk|animated sci-fi|open movie|western|superman|bugs bunny|daffy|elmer|sherlock holmes|film noir|captain kidd|frank sinatra|cartoon|slapstick|pirate treasure|rooftop dance|street dance|dance cypher|club dj|dj drop|neon club|billie holiday|testing vibe loop|duet with @|sprite fright|pet projects|wing it|charade|royal wedding|his girl friday|mclintock|one-eyed jacks)\b/i

async function pullVibeLoopCreatorVideosGlobal(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const settled = await Promise.allSettled(
    VIBELOOP_SYNC_QUERIES.map(async (q) => {
      const url = q
        ? `https://noctis.social/api/v1/feed?q=${encodeURIComponent(q)}&limit=40`
        : `https://noctis.social/api/v1/feed?limit=50`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnVibeLoopSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(5500),
        cache: "no-store",
      })
      if (!res.ok) return [] as any[]
      const json: any = await res.json().catch(() => null)
      return Array.isArray(json?.items) ? json.items : []
    })
  )

  const seenVideoUrls = new Set<string>()
  const out: GlobalProfessionVideo[] = []

  for (const s of settled) {
    if (s.status !== "fulfilled") continue
    for (const it of s.value) {
      if (out.length >= params.maxTotal) break
      const rawId = String(it?.id || "").trim()
      const videoUrl = String(it?.videoUrl || "").trim()
      const coverUrl = String(it?.coverUrl || it?.posterUrl || it?.thumbnailUrl || "").trim()
      const rawCaption = decodeXmlEntities(String(it?.caption || it?.title || "")).trim()
      if (!rawId || !videoUrl || !coverUrl) continue
      // Strictly native HTML5 MP4s only — never YouTube or dark slideshow cards
      if (!/\.mp4(\?|$)/i.test(videoUrl)) continue
      if (/youtube\.com|youtu\.be|bazaar-catalog-music/i.test(videoUrl)) continue
      // Skip sponsored product commercials (handled cleanly by /api/connectin/sponsored-catalog)
      if (/^(vid-omni-|vid-eats-|vid-org-|vid-kling-prod-|vid-bzr-|vid-new-arrival-)/i.test(rawId)) continue
      // Skip raw webcam/duet/screen-recording tests
      if (/vibeloop-camera-|vibeloop-duet-|vibeloop-fx-|win_20\d{6}|webm_12mb_clip|313016d2-70f9/i.test(videoUrl)) continue
      if (/^(shot on vibeloop #creators|testing vibe loop)$/i.test(rawCaption)) continue
      // Skip movies, cartoons, dance & club entertainment
      if (VIBELOOP_NON_PROFESSION_RE.test(rawCaption)) continue
      if (PEERTUBE_META_NOISE_RE.test(rawCaption)) continue

      // Deduplicate strictly by videoUrl so duplicate uploads never repeat
      const normUrl = videoUrl.toLowerCase()
      if (seenVideoUrls.has(normUrl)) continue

      // Clean hashtags & decorative prefixes for crisp ConnectLn presentation
      const cleanTitle = rawCaption
        .replace(/#[a-zA-Z0-9_]+/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 128)
      if (cleanTitle.length < 10) continue

      // Require strict ConnectLn profession relevance match
      const resolvedEnclave = classifyEnclaveFromText(
        `${cleanTitle} ${Array.isArray(it?.hashtags) ? it.hashtags.join(" ") : ""}`,
        /\b(barista|espresso|pour-over|coffee|wok|chef|plating|kitchen)\b/i.test(rawCaption)
          ? "culinary_hospitality_events"
          : /\b(office|business|founder|desk|career|startup)\b/i.test(rawCaption)
          ? "commerce_small_business"
          : ""
      )
      if (!resolvedEnclave) continue
      if (params.enclaves && params.enclaves.length > 0 && !params.enclaves.includes(resolvedEnclave)) {
        continue
      }

      seenVideoUrls.add(normUrl)
      const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.creative_media_arts
      const creatorName = String(
        it?.creatorDisplayName || it?.creatorUsername || "VibeLoop Creator"
      ).trim()
      const durSec = Number(it?.duration || 0)

      out.push({
        id: `gvid_vl_${rawId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 56)}`,
        sourceProvider: "vibeloop",
        sourceLabel: "VibeLoop · ConnectLn 360",
        externalId: rawId,
        title: cleanTitle,
        description: `${cleanTitle} — Native creator stream synced directly from VibeLoop · ConnectLn 360.`,
        creatorName,
        creatorHeadline: `${encMeta.categoryLabel} · Creator on VibeLoop · ConnectLn 360`,
        creatorDomain: "noctis.social",
        enclaveId: resolvedEnclave,
        professionId: encMeta.defaultProfessionId,
        categoryLabel: encMeta.categoryLabel,
        sourceLanguage: "en",
        sourceLanguageLabel: "🇺🇸 English",
        countryOrRegion: "Global",
        directVideoUrl: videoUrl.replace(/^http:\/\//i, "https://"),
        sourceVideoUrl: `https://noctis.social/v/${encodeURIComponent(rawId)}`,
        thumbnailUrl: coverUrl.replace(/^http:\/\//i, "https://"),
        duration: durSec > 0 ? formatSecondsDuration(durSec) : "01:30",
        licenseLabel: GLOBAL_VIDEO_SOURCE_META.vibeloop.licenseDefault,
        publishedAtIso: String(it?.publishedAt || new Date().toISOString()),
        syncedAtMs: Date.now(),
        viewsCount: Math.max(480, Number(it?.viewsCount || 1250)),
        hashtags: buildHashtags(resolvedEnclave, "vibeloop", "en"),
      })
    }
  }

  return dedupeGlobalVideos(out).slice(0, params.maxTotal)
}

// =====================================================================
// ADAPTER 6: VIMEO PUBLIC CHANNELS + OEMBED VERIFIED
// =====================================================================
const VIMEO_GLOBAL_CHANNELS: Array<{ slug: string; enclaveId: string }> = [
  { slug: "channels/craft/videos/rss", enclaveId: "trades_construction" },
  { slug: "channels/architecture/videos/rss", enclaveId: "creative_media_arts" },
  { slug: "channels/science/videos/rss", enclaveId: "science_laboratory_research" },
  { slug: "channels/design/videos/rss", enclaveId: "creative_media_arts" },
]

async function pullVimeoGlobal(maxTotal: number): Promise<GlobalProfessionVideo[]> {
  const candidates: Array<{ link: string; title: string; enclaveId: string }> = []
  await Promise.allSettled(
    VIMEO_GLOBAL_CHANNELS.map(async (ch) => {
      const res = await fetch(`https://vimeo.com/${ch.slug}`, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      })
      if (!res.ok) return
      const xml = await res.text()
      const items = xml.match(/<item>[\s\S]*?<\/item>/g) || []
      for (const item of items.slice(0, 3)) {
        const link = decodeXmlEntities(item.match(/<link>([\s\S]*?)<\/link>/)?.[1] || "")
        const title = decodeXmlEntities(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "")
        if (link && isCleanGlobalVideoTitle(title)) {
          candidates.push({ link, title, enclaveId: ch.enclaveId })
        }
      }
    })
  )

  const out: GlobalProfessionVideo[] = []
  const settled = await Promise.allSettled(
    candidates.slice(0, 6).map(async (c) => {
      const res = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(c.link)}`, {
        signal: AbortSignal.timeout(3500),
        cache: "no-store",
      })
      if (!res.ok) return null
      const d: any = await res.json().catch(() => null)
      if (!d?.video_id || !d?.thumbnail_url) return null
      const vidId = String(d.video_id)
      if (BLOCKED_401_VIMEO_IDS.has(vidId)) return null
      // Verify the Vimeo embed player actually returns 200 OK (skip 401/403 privacy-locked videos that show black screens)
      try {
        const playerCheck = await fetch(`https://player.vimeo.com/video/${vidId}`, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
            Referer: "https://conectln.com/",
          },
          signal: AbortSignal.timeout(3000),
          cache: "no-store",
        })
        if (!playerCheck.ok) return null
      } catch {
        return null
      }
      const finalTitle = decodeXmlEntities(String(d.title || c.title)).slice(0, 125)
      const creator = String(d.author_name || "Vimeo Filmmaker").trim()
      if (!isCleanGlobalVideoTitle(finalTitle, creator)) return null

      const langMeta = resolveLangMeta(detectNonEnglishLanguageFromText(finalTitle) || "en")
      const resolvedEnclave = classifyEnclaveFromText(finalTitle, c.enclaveId)
      const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.creative_media_arts

      return {
        id: `gvid_vimeo_${vidId}`,
        sourceProvider: "vimeo" as const,
        sourceLabel: `Vimeo · ${langMeta.label}`,
        externalId: vidId,
        title: finalTitle,
        description: `Verified Vimeo ${encMeta.categoryLabel} feature by ${creator}.`,
        creatorName: creator,
        creatorHeadline: `${encMeta.categoryLabel} · Vimeo Verified Creator`,
        creatorDomain: "vimeo.com",
        enclaveId: resolvedEnclave,
        professionId: encMeta.defaultProfessionId,
        categoryLabel: encMeta.categoryLabel,
        sourceLanguage: langMeta.code,
        sourceLanguageLabel: langMeta.label,
        countryOrRegion: langMeta.region,
        embedUrl: `https://player.vimeo.com/video/${vidId}`,
        sourceVideoUrl: c.link,
        thumbnailUrl: String(d.thumbnail_url).replace(/^http:\/\//i, "https://"),
        duration: formatSecondsDuration(Number(d.duration || 240)),
        licenseLabel: GLOBAL_VIDEO_SOURCE_META.vimeo.licenseDefault,
        publishedAtIso: new Date().toISOString(),
        syncedAtMs: Date.now(),
        viewsCount: 1120,
        hashtags: buildHashtags(resolvedEnclave, "vimeo", langMeta.code),
      } satisfies GlobalProfessionVideo
    })
  )

  for (const r of settled) {
    if (r.status === "fulfilled" && r.value && out.length < maxTotal) {
      out.push(r.value)
    }
  }
  return out
}

// =====================================================================
// ADAPTER 6B: CERN OPEN VIDEOS REST API (100% Direct HTML5 MP4s!)
// Electrical & Civil Engineering, Electronics, Robotics, Medical Imaging,
// Industrial Safety, Cryogenics, Computing & Laboratory Science
// =====================================================================
const CERN_PROFESSION_QUERIES: Array<{ q: string; enclaveId: string }> = [
  { q: "engineering", enclaveId: "trades_construction" },
  { q: "electronics", enclaveId: "telecom_digital_infrastructure" },
  { q: "computing", enclaveId: "tech_software" },
  { q: "medical", enclaveId: "healthcare_medicine" },
  { q: "safety", enclaveId: "community_civic_security" },
  { q: "robotics", enclaveId: "manufacturing_industrial" },
  { q: "cryogenics", enclaveId: "energy_utilities_environment" },
  { q: "civil engineering", enclaveId: "trades_construction" },
]

async function pullCernOpenVideosGlobal(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const pool =
    params.enclaves && params.enclaves.length > 0
      ? CERN_PROFESSION_QUERIES.filter((x) => params.enclaves!.includes(x.enclaveId))
      : CERN_PROFESSION_QUERIES
  const picks = (pool.length > 0 ? pool : CERN_PROFESSION_QUERIES).slice(0, 8)

  const settled = await Promise.allSettled(
    picks.map(async ({ q, enclaveId }) => {
      const url = `https://videos.cern.ch/api/records/?size=8&q=${encodeURIComponent(q)}`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(5500),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const hits: any[] = Array.isArray(json?.hits?.hits) ? json.hits.hits : []
      const out: GlobalProfessionVideo[] = []

      for (const hit of hits) {
        const meta = hit?.metadata || {}
        const recId = String(hit?.id || meta?.recid || "").trim()
        const title = decodeXmlEntities(String(meta?.title?.title || "")).slice(0, 128)
        if (!recId || !title || title.length < 8) continue
        if (!isCleanGlobalVideoTitle(title, "CERN")) continue

        const files: any[] = Array.isArray(meta?._files) ? meta._files : []
        const videoFile = files.find(
          (f) => f?.tags?.media_type === "video" || /\.mp4$/i.test(String(f?.key || ""))
        )
        if (!videoFile) continue

        const subformats: any[] = Array.isArray(videoFile?.subformat) ? videoFile.subformat : []
        const pickSub =
          subformats.find((sf) => /720p\.mp4$/i.test(String(sf?.key || "")) && sf?.links?.self) ||
          subformats.find((sf) => /1080p\.mp4$/i.test(String(sf?.key || "")) && sf?.links?.self) ||
          subformats.find((sf) => /480p\.mp4$/i.test(String(sf?.key || "")) && sf?.links?.self) ||
          subformats.find((sf) => /\.mp4$/i.test(String(sf?.key || "")) && sf?.links?.self)
        const rawMp4Url = String(pickSub?.links?.self || videoFile?.links?.self || "").split("?")[0]
        if (!rawMp4Url || !rawMp4Url.startsWith("https://")) continue

        const frames: any[] = Array.isArray(videoFile?.frame) ? videoFile.frame : []
        const midFrame = frames[Math.min(2, Math.max(0, frames.length - 1))] || frames[0]
        const thumbUrl = String(midFrame?.links?.self || "").split("?")[0]
        if (!thumbUrl || !thumbUrl.startsWith("https://")) continue

        const descClean = decodeXmlEntities(String(meta?.description || "")).slice(0, 260)
        const resolvedEnclave = classifyEnclaveFromText(`${title} ${descClean}`, enclaveId)
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.science_laboratory_research
        const rawLang = String(meta?.language || "en").toLowerCase().slice(0, 2)
        const langMeta = resolveLangMeta(rawLang, `${title} ${descClean}`)
        const durSec = Number(meta?.duration || 0)

        out.push({
          id: `gvid_cern_${recId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 52)}`,
          sourceProvider: "cern",
          sourceLabel: `CERN Open Media · ${langMeta.label}`,
          externalId: recId,
          title,
          description:
            descClean ||
            `Official CERN Open ${encMeta.categoryLabel} video briefing (Geneva, Switzerland).`,
          creatorName: "CERN Engineering & Research",
          creatorHeadline: `${encMeta.categoryLabel} · Official CERN Open Media`,
          creatorDomain: "videos.cern.ch",
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: langMeta.code,
          sourceLanguageLabel: langMeta.label,
          countryOrRegion: "Europe / Switzerland",
          directVideoUrl: rawMp4Url,
          sourceVideoUrl: `https://videos.cern.ch/record/${encodeURIComponent(recId)}`,
          thumbnailUrl: thumbUrl,
          duration: durSec > 0 ? formatSecondsDuration(durSec) : "05:30",
          licenseLabel: GLOBAL_VIDEO_SOURCE_META.cern.licenseDefault,
          publishedAtIso: String(meta?.publication_date || meta?.date || new Date().toISOString()),
          syncedAtMs: Date.now(),
          viewsCount: 1940,
          hashtags: buildHashtags(resolvedEnclave, "cern", langMeta.code),
        })
      }
      return out
    })
  )

  // Deduplicate by normalized title as well so CERN series with identical short titles never repeat
  const seenTitles = new Set<string>()
  const unique: GlobalProfessionVideo[] = []
  for (const item of dedupeGlobalVideos(settled.flatMap((r) => (r.status === "fulfilled" ? r.value : [])))) {
    const tKey = item.title.toLowerCase().replace(/[^a-z0-9]+/g, "")
    if (seenTitles.has(tKey)) continue
    seenTitles.add(tKey)
    unique.push(item)
    if (unique.length >= params.maxTotal) break
  }
  return unique
}

// =====================================================================
// ADAPTER 6C: CCC MEDIA ENGINEERING & CYBERSECURITY API (Direct MP4s!)
// Cybersecurity, Cryptography, Linux/DevOps, Hardware, Networking,
// Robotics & Healthcare Medical Device Systems — 100% Direct H.264 MP4!
// =====================================================================
const CCC_PROFESSION_QUERIES: Array<{ q: string; enclaveId: string }> = [
  { q: "cybersecurity", enclaveId: "tech_cybersecurity" },
  { q: "cryptography", enclaveId: "tech_cybersecurity" },
  { q: "networking", enclaveId: "telecom_digital_infrastructure" },
  { q: "hardware", enclaveId: "telecom_digital_infrastructure" },
  { q: "robotics", enclaveId: "manufacturing_industrial" },
  { q: "medical", enclaveId: "healthcare_medicine" },
  { q: "linux", enclaveId: "tech_software" },
  { q: "software", enclaveId: "tech_software" },
]

const CCC_LANG_MAP: Record<string, string> = {
  eng: "en",
  deu: "de",
  fra: "fr",
  spa: "es",
  por: "pt",
  ita: "it",
  nld: "nl",
  pol: "pl",
  rus: "ru",
}

async function pullCccMediaEngineeringGlobal(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  const pool =
    params.enclaves && params.enclaves.length > 0
      ? CCC_PROFESSION_QUERIES.filter((x) => params.enclaves!.includes(x.enclaveId))
      : CCC_PROFESSION_QUERIES
  const picks = (pool.length > 0 ? pool : CCC_PROFESSION_QUERIES).slice(0, 8)

  const settled = await Promise.allSettled(
    picks.map(async ({ q, enclaveId }) => {
      const res = await fetch(
        `https://api.media.ccc.de/public/events/search?q=${encodeURIComponent(q)}`,
        {
          headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
          signal: AbortSignal.timeout(5500),
          cache: "no-store",
        }
      )
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const events: any[] = Array.isArray(json?.events) ? json.events : []

      // Prefer English talks first, filter out noise/profanity titles, resolve direct MP4s in parallel
      const candidates = events
        .filter((e) => {
          const title = String(e?.title || "").trim()
          const dur = Number(e?.length || 0)
          if (!e?.guid || !e?.url || !e?.thumb_url || title.length < 10) return false
          if (dur < 120 || dur > 5400) return false
          if (!isCleanGlobalVideoTitle(title)) return false
          if (PEERTUBE_META_NOISE_RE.test(title) || /\b(bullshit|fuck|shit|games|podcast)\b/i.test(title)) return false
          return true
        })
        .sort((a, b) => {
          const aEn = String(a?.original_language || "").includes("eng") ? 0 : 1
          const bEn = String(b?.original_language || "").includes("eng") ? 0 : 1
          return aEn - bEn
        })
        .slice(0, 5)

      const resolved = await Promise.allSettled(
        candidates.map(async (ev) => {
          const detRes = await fetch(String(ev.url), {
            headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
            signal: AbortSignal.timeout(4000),
            cache: "no-store",
          }).catch(() => null)
          if (!detRes?.ok) return null
          const det: any = await detRes.json().catch(() => null)
          const recs: any[] = Array.isArray(det?.recordings) ? det.recordings : []
          const mp4Rec =
            recs.find(
              (r) =>
                r?.mime_type === "video/mp4" &&
                r?.high_quality === true &&
                String(r?.recording_url || "").startsWith("https://")
            ) ||
            recs.find(
              (r) =>
                r?.mime_type === "video/mp4" &&
                String(r?.recording_url || "").startsWith("https://")
            )
          if (!mp4Rec?.recording_url) return null

          const title = decodeXmlEntities(String(det?.title || ev.title || "")).slice(0, 128)
          const descClean = decodeXmlEntities(String(det?.description || ev.description || "")).slice(0, 260)
          const resolvedEnclave = classifyEnclaveFromText(`${title} ${descClean}`, enclaveId)
          const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.tech_cybersecurity
          const rawLang3 = String(det?.original_language || ev.original_language || "eng")
            .split("-")[0]
            .toLowerCase()
          const iso2 = CCC_LANG_MAP[rawLang3] || detectNonEnglishLanguageFromText(title) || "en"
          const langMeta = resolveLangMeta(iso2, `${title} ${descClean}`)
          const persons: string[] = Array.isArray(det?.persons) ? det.persons.filter(Boolean) : []
          const creator = persons.slice(0, 2).join(", ") || "CCC Technical Speaker"

          const video: GlobalProfessionVideo = {
            id: `gvid_ccc_${String(ev.guid).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 52)}`,
            sourceProvider: "ccc_media",
            sourceLabel: `CCC Engineering · ${langMeta.label}`,
            externalId: String(ev.guid),
            title,
            description:
              descClean ||
              `Technical ${encMeta.categoryLabel} engineering talk by ${creator} (media.ccc.de).`,
            creatorName: creator,
            creatorHeadline: `${encMeta.categoryLabel} · media.ccc.de Technical Conference`,
            creatorDomain: "media.ccc.de",
            enclaveId: resolvedEnclave,
            professionId: encMeta.defaultProfessionId,
            categoryLabel: encMeta.categoryLabel,
            sourceLanguage: langMeta.code,
            sourceLanguageLabel: langMeta.label,
            countryOrRegion: langMeta.region,
            directVideoUrl: String(mp4Rec.recording_url),
            sourceVideoUrl: String(det?.frontend_link || ev.frontend_link || `https://media.ccc.de/v/${ev.slug}`),
            thumbnailUrl: String(det?.poster_url || det?.thumb_url || ev.thumb_url).replace(/^http:\/\//i, "https://"),
            duration: formatSecondsDuration(Number(det?.length || ev.length || 1800)),
            licenseLabel: GLOBAL_VIDEO_SOURCE_META.ccc_media.licenseDefault,
            publishedAtIso: String(det?.release_date || ev.release_date || new Date().toISOString()),
            syncedAtMs: Date.now(),
            viewsCount: Math.max(850, Number(det?.view_count || ev.view_count || 1850)),
            hashtags: buildHashtags(resolvedEnclave, "ccc_media", langMeta.code),
          }
          return video
        })
      )

      return resolved
        .map((r) => (r.status === "fulfilled" ? r.value : null))
        .filter((v): v is GlobalProfessionVideo => Boolean(v))
    })
  )

  return dedupeGlobalVideos(
    settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  ).slice(0, params.maxTotal)
}

// =====================================================================
// ADAPTER 6D: TED TALKS OFFICIAL RSS + OEMBED (Zero YouTube!)
// Business, Finance, AI, Medicine, Architecture, Law & Leadership
// =====================================================================
async function pullTedTalksGlobal(params: {
  enclaves?: string[]
  maxTotal: number
}): Promise<GlobalProfessionVideo[]> {
  try {
    const res = await fetch("https://pa.tedcdn.com/feeds/talks.rss", {
      headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
      signal: AbortSignal.timeout(5500),
      cache: "no-store",
    })
    if (!res.ok || !res.body) return []

    // Stream-read only the first ~480KB (~45-60 latest TED Talks) so it completes in <400ms!
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let xml = ""
    while (xml.length < 480000) {
      const { done, value } = await reader.read()
      if (done) break
      xml += decoder.decode(value, { stream: true })
    }
    try {
      await reader.cancel()
    } catch {}

    const rawItems = xml.split("<item>").slice(1, 55)
    const candidates: Array<{ talkId: string; title: string; dur: string; pubDate: string; enclaveId: string }> = []
    const seenIds = new Set<string>()

    for (const raw of rawItems) {
      const tidMatch = raw.match(/<acast:episodeUrl>\s*tid(\d+)tid\s*<\/acast:episodeUrl>/i)
      const talkId = tidMatch?.[1]
      if (!talkId || seenIds.has(talkId)) continue
      const titleRaw =
        (raw.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i) ||
          raw.match(/<title>([\s\S]*?)<\/title>/i))?.[1] || ""
      const title = decodeXmlEntities(titleRaw).slice(0, 128)
      if (!title || !isCleanGlobalVideoTitle(title)) continue
      if (PEERTUBE_META_NOISE_RE.test(title)) continue

      // Strictly filter TED Talks to ConnectLn professional domains (AI, Medicine, Finance, Law, Architecture, Business, Science, Climate, Engineering)
      const resolvedEnclave = classifyEnclaveFromText(
        title,
        /\b(ai\b|agent|business|workplace|leadership|career|startup|company|economy|climate|energy|health|doctor|brain|city|cities|design|future of work)\b/i.test(
          title
        )
          ? "commerce_small_business"
          : ""
      )
      if (!resolvedEnclave) continue
      if (params.enclaves && params.enclaves.length > 0 && !params.enclaves.includes(resolvedEnclave)) {
        continue
      }
      seenIds.add(talkId)
      const dur = (raw.match(/<itunes:duration>([^<]+)<\/itunes:duration>/i) || [])[1]?.trim() || "14:00"
      const pubDate = (raw.match(/<pubDate>([^<]+)<\/pubDate>/i) || [])[1]?.trim() || ""
      candidates.push({ talkId, title, dur, pubDate, enclaveId: resolvedEnclave })
      if (candidates.length >= Math.min(24, params.maxTotal + 4)) break
    }

    const settled = await Promise.allSettled(
      candidates.map(async (c) => {
        const talkUrl = `https://www.ted.com/talks/${c.talkId}`
        const oeRes = await fetch(
          `https://www.ted.com/services/v1/oembed.json?url=${encodeURIComponent(talkUrl)}`,
          {
            headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
            signal: AbortSignal.timeout(4000),
            cache: "no-store",
          }
        ).catch(() => null)
        if (!oeRes?.ok) return null
        const oe: any = await oeRes.json().catch(() => null)
        const embedSrc = String(oe?.html || "").match(/src="(https:\/\/embed\.ted\.com\/talks\/[^"]+)"/i)?.[1]
        const thumbUrl = String(oe?.thumbnail_url || "").trim()
        if (!embedSrc || !thumbUrl) return null

        const cleanTitle = decodeXmlEntities(String(oe?.title || c.title)).slice(0, 128)
        const creator = decodeXmlEntities(String(oe?.author_name || "TED Speaker")).slice(0, 72)
        const encMeta = ENCLAVE_META[c.enclaveId] || ENCLAVE_META.commerce_small_business
        const pubIso = c.pubDate && !Number.isNaN(Date.parse(c.pubDate))
          ? new Date(c.pubDate).toISOString()
          : new Date().toISOString()

        const video: GlobalProfessionVideo = {
          id: `gvid_ted_${c.talkId}`,
          sourceProvider: "ted",
          sourceLabel: "TED Talks · 🇺🇸 English",
          externalId: c.talkId,
          title: cleanTitle,
          description: `Official TED keynote on ${encMeta.categoryLabel} by ${creator}.`,
          creatorName: creator,
          creatorHeadline: `${encMeta.categoryLabel} · Official TED Keynote`,
          creatorDomain: "ted.com",
          enclaveId: c.enclaveId,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: "en",
          sourceLanguageLabel: "🇺🇸 English",
          countryOrRegion: "Global",
          embedUrl: embedSrc,
          sourceVideoUrl: talkUrl,
          thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
          duration: c.dur,
          licenseLabel: GLOBAL_VIDEO_SOURCE_META.ted.licenseDefault,
          publishedAtIso: pubIso,
          syncedAtMs: Date.now(),
          viewsCount: 3400,
          hashtags: buildHashtags(c.enclaveId, "ted", "en"),
        }
        return video
      })
    )

    return dedupeGlobalVideos(
      settled
        .map((r) => (r.status === "fulfilled" ? r.value : null))
        .filter((v): v is GlobalProfessionVideo => Boolean(v))
    ).slice(0, params.maxTotal)
  } catch {
    return []
  }
}

// =====================================================================
// ADAPTER 7: GLOBAL MULTILINGUAL YOUTUBE RSS CHANNELS (LIVE-VERIFIED)
// =====================================================================
export const GLOBAL_MULTILINGUAL_YT_CHANNELS: Array<{
  channelId: string
  creatorName: string
  enclaveId: string
  langCode: string
  region: string
}> = [
  { channelId: "UC3aj05GEEyzdwpMozDUExaw", creatorName: "midudev (Ingeniería de Software)", enclaveId: "tech_software", langCode: "es", region: "Spain & Latin America" },
  { channelId: "UCxPD7bsocoAMq8Dj18kmGyQ", creatorName: "MoureDev (Desarrollo Profesional)", enclaveId: "tech_software", langCode: "es", region: "Spain & LatAm" },
  { channelId: "UCj_iGliGCkHaKSZ9wvU_k-w", creatorName: "Grafikart (Développement & Architecture)", enclaveId: "tech_software", langCode: "fr", region: "France & Francophone" },
  { channelId: "UCMOqf8ab-42UUQIdVoKwjlQ", creatorName: "Practical Engineering (Civil & Grid)", enclaveId: "trades_construction", langCode: "en", region: "Global Engineering" },
  { channelId: "UCSNkfKl4cU-55Nm-ovsvOHQ", creatorName: "Elzero Web School (Software Engineering)", enclaveId: "tech_software", langCode: "ar", region: "Middle East & North Africa" },
  { channelId: "UCeVMnSShP_Iviwkknt83cww", creatorName: "CodeWithHarry (CS & Cloud Engineering)", enclaveId: "tech_software", langCode: "hi", region: "India & South Asia" },
  { channelId: "UCUpJs89fSBXNolQGOYKn0YQ", creatorName: "Nomad Coders (Full-Stack Engineering)", enclaveId: "tech_software", langCode: "ko", region: "South Korea" },
  { channelId: "UCSs4A6HYKmHA2MG_0z-F0xw", creatorName: "李永乐老师 (Applied Physics & Finance)", enclaveId: "science_laboratory_research", langCode: "zh", region: "Global Chinese STEM" },
]

async function pullGlobalMultilingualYouTubeRss(params: {
  languages?: string[]
  maxPerChannel: number
}): Promise<GlobalProfessionVideo[]> {
  const pool =
    params.languages && params.languages.length > 0
      ? GLOBAL_MULTILINGUAL_YT_CHANNELS.filter((c) => params.languages!.includes(c.langCode))
      : GLOBAL_MULTILINGUAL_YT_CHANNELS
  const picks = (pool.length > 0 ? pool : GLOBAL_MULTILINGUAL_YT_CHANNELS).slice(0, 8)

  const settled = await Promise.allSettled(
    picks.map(async (ch) => {
      const res = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(ch.channelId)}`,
        {
          headers: { "User-Agent": "ConnectLnGlobalVideoSync/1.0 (https://conectln.com)" },
          signal: AbortSignal.timeout(4000),
          cache: "no-store",
        }
      )
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const xml = await res.text()
      const entries = Array.from(xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)).map((m) => m[1])
      const out: GlobalProfessionVideo[] = []
      const langMeta = resolveLangMeta(ch.langCode)

      for (const entryXml of entries.slice(0, 8)) {
        if (out.length >= params.maxPerChannel) break
        const videoId = entryXml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim()
        if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) continue
        const linkHref = entryXml.match(/<link[^>]+href="([^"]+)"/)?.[1] || ""
        if (linkHref.includes("/shorts/")) continue
        const title = decodeXmlEntities(entryXml.match(/<title>([\s\S]*?)<\/title>/)?.[1] || "").slice(0, 125)
        if (!isCleanGlobalVideoTitle(title, ch.creatorName)) continue

        const pubIso = entryXml.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || new Date().toISOString()
        const rawDesc = decodeXmlEntities(entryXml.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] || "").slice(0, 260)
        const resolvedEnclave = classifyEnclaveFromText(`${title} ${rawDesc}`, ch.enclaveId)
        const encMeta = ENCLAVE_META[resolvedEnclave] || ENCLAVE_META.education_workforce

        out.push({
          id: `gvid_yt_${videoId}`,
          sourceProvider: "youtube",
          sourceLabel: `ConnectLn Global · ${langMeta.label}`,
          externalId: videoId,
          title,
          description: rawDesc || `${encMeta.categoryLabel} international session in ${langMeta.name} by ${ch.creatorName}.`,
          creatorName: ch.creatorName,
          creatorHeadline: `${encMeta.categoryLabel} · ${langMeta.label} · ${ch.region}`,
          creatorDomain: "youtube.com",
          enclaveId: resolvedEnclave,
          professionId: encMeta.defaultProfessionId,
          categoryLabel: encMeta.categoryLabel,
          sourceLanguage: langMeta.code,
          sourceLanguageLabel: langMeta.label,
          countryOrRegion: ch.region,
          youtubeId: videoId,
          sourceVideoUrl: `https://www.youtube.com/watch?v=${videoId}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          duration: "09:30",
          licenseLabel: GLOBAL_VIDEO_SOURCE_META.youtube.licenseDefault,
          publishedAtIso: pubIso,
          syncedAtMs: Date.now(),
          viewsCount: 2800,
          hashtags: buildHashtags(resolvedEnclave, "youtube", langMeta.code),
        })
      }
      return out
    })
  )

  return settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
}

// =====================================================================
// STORAGE (MONGODB ATLAS + IN-MEMORY CACHE) & BREAKDOWNS
// =====================================================================
function computeBreakdowns(videos: GlobalProfessionVideo[]) {
  const sourceBreakdown: Record<string, number> = {}
  const languageBreakdown: Record<string, number> = {}
  const enclaveBreakdown: Record<string, number> = {}
  for (const v of videos) {
    sourceBreakdown[v.sourceProvider] = (sourceBreakdown[v.sourceProvider] || 0) + 1
    languageBreakdown[v.sourceLanguage] = (languageBreakdown[v.sourceLanguage] || 0) + 1
    enclaveBreakdown[v.enclaveId] = (enclaveBreakdown[v.enclaveId] || 0) + 1
  }
  return { sourceBreakdown, languageBreakdown, enclaveBreakdown }
}

function dedupeGlobalVideos(list: GlobalProfessionVideo[]): GlobalProfessionVideo[] {
  const seen = new Set<string>()
  const out: GlobalProfessionVideo[] = []
  for (const v of list) {
    if (!v || !v.id || !v.title) continue
    const key = v.youtubeId
      ? `yt:${v.youtubeId}`
      : `${v.sourceProvider}:${v.externalId || v.sourceVideoUrl}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(v)
  }
  return out
}

async function readGlobalArchiveFromMongo(): Promise<{
  videos: GlobalProfessionVideo[]
  meta: GlobalVideoSyncMeta | null
  mongoConnected: boolean
}> {
  if (isConnectLnMongoConfigured()) {
    try {
      const db = await getConnectLnMongoDb()
      if (db) {
        const col = db.collection<Record<string, any>>(MONGO_COLLECTION)
        const [metaDoc, docs] = await Promise.all([
          col.findOne({ _id: META_DOC_ID as any }),
          col
            .find({ docType: { $ne: "meta" } })
            .sort({ syncedAtMs: -1 })
            .limit(600)
            .toArray(),
        ])

        let meta: GlobalVideoSyncMeta | null = null
        if (metaDoc) {
          const { _id, docType, ...rest } = metaDoc
          meta = rest as GlobalVideoSyncMeta
        }
        const videos: GlobalProfessionVideo[] = []
        const staleBlockedIds: string[] = []
        for (const doc of docs) {
          if (String(doc._id) === META_DOC_ID || doc.docType === "meta") continue
          if (doc.id && doc.title && doc.sourceProvider) {
            const { _id, docType, ...vid } = doc
            const candidate = vid as GlobalProfessionVideo
            if (!isAllowedGlobalVideoEmbed(candidate)) {
              staleBlockedIds.push(String(doc._id))
              continue
            }
            videos.push(candidate)
          }
        }
        // Auto-prune unallowlisted PeerTube hosts / blocked titles from MongoDB so broken gray iframes never return
        if (staleBlockedIds.length > 0) {
          col.deleteMany({ _id: { $in: staleBlockedIds as any[] } }).catch(() => {})
          const cleanDeduped = dedupeGlobalVideos(videos)
          const breakdowns = computeBreakdowns(cleanDeduped)
          if (meta) {
            meta = {
              ...meta,
              totalVideos: cleanDeduped.length,
              ...breakdowns,
            }
            col
              .updateOne(
                { _id: META_DOC_ID as any },
                { $set: { ...meta, _id: META_DOC_ID, docType: "meta", updatedAtMs: Date.now() } },
                { upsert: true }
              )
              .catch(() => {})
          }
          return { videos: cleanDeduped, meta, mongoConnected: true }
        }
        return { videos: dedupeGlobalVideos(videos), meta, mongoConnected: true }
      }
    } catch (err) {
      console.warn("[global-video-engine] MongoDB read warning:", (err as any)?.message)
    }
  }
  return {
    videos: gGlobal.__connectlnGlobalVideos || [],
    meta: gGlobal.__connectlnGlobalMeta || null,
    mongoConnected: false,
  }
}

async function saveGlobalArchiveToMongo(
  newVideos: GlobalProfessionVideo[],
  meta: GlobalVideoSyncMeta
): Promise<boolean> {
  if (!isConnectLnMongoConfigured()) return false
  try {
    const db = await getConnectLnMongoDb()
    if (!db) return false
    const col = db.collection<Record<string, any>>(MONGO_COLLECTION)
    if (newVideos.length > 0) {
      await col.bulkWrite(
        newVideos.map((v) => ({
          updateOne: {
            filter: { _id: v.id as any },
            update: { $setOnInsert: { ...v, _id: v.id, docType: "video" } },
            upsert: true,
          },
        })),
        { ordered: false }
      )
    }
    await col.updateOne(
      { _id: META_DOC_ID as any },
      { $set: { ...meta, _id: META_DOC_ID, docType: "meta", updatedAtMs: Date.now() } },
      { upsert: true }
    )
    return true
  } catch (err) {
    console.warn("[global-video-engine] MongoDB write warning:", (err as any)?.message)
    return false
  }
}

/**
 * Orchestrates a fast, parallel global video pull across 7 legitimate non-YouTube + YouTube sources,
 * covering requested languages & profession enclaves (or rotating globally across all 21 major languages & 22 enclaves).
 */
function interleaveNonYouTubeFirst(list: GlobalProfessionVideo[]): GlobalProfessionVideo[] {
  const buckets: GlobalProfessionVideo[][] = [
    list.filter((v) => v.sourceProvider === "cern"),
    list.filter((v) => v.sourceProvider === "ccc_media"),
    list.filter((v) => v.sourceProvider === "vibeloop"),
    list.filter((v) => v.sourceProvider === "nasa"),
    list.filter((v) => v.sourceProvider === "ted"),
    list.filter((v) => v.sourceProvider === "peertube"),
    list.filter((v) => v.sourceProvider === "archive_org"),
    list.filter((v) => v.sourceProvider === "wikimedia"),
    list.filter((v) => v.sourceProvider === "vimeo"),
    list.filter(
      (v) =>
        v.sourceProvider !== "cern" &&
        v.sourceProvider !== "ccc_media" &&
        v.sourceProvider !== "vibeloop" &&
        v.sourceProvider !== "nasa" &&
        v.sourceProvider !== "ted" &&
        v.sourceProvider !== "peertube" &&
        v.sourceProvider !== "archive_org" &&
        v.sourceProvider !== "wikimedia" &&
        v.sourceProvider !== "vimeo" &&
        v.sourceProvider !== "youtube"
    ),
  ].filter((b) => b.length > 0)

  const nonYt: GlobalProfessionVideo[] = []
  const maxLen = Math.max(0, ...buckets.map((b) => b.length))
  for (let i = 0; i < maxLen; i++) {
    for (const b of buckets) {
      if (i < b.length) nonYt.push(b[i])
    }
  }
  const yt = list.filter((v) => v.sourceProvider === "youtube")
  return [...nonYt, ...yt]
}

export async function getOrPullGlobalProfessionVideos(options?: {
  forceSync?: boolean
  languages?: string[]
  enclaves?: string[]
  sources?: GlobalVideoSourceProvider[]
  triggeredBy?: string
}): Promise<{
  videos: GlobalProfessionVideo[]
  addedVideos: GlobalProfessionVideo[]
  meta: GlobalVideoSyncMeta
  mongoConnected: boolean
}> {
  const forceSync = Boolean(options?.forceSync)
  const triggeredBy = options?.triggeredBy || "global-multi-source-sync"
  const now = Date.now()

  let existingVideos = gGlobal.__connectlnGlobalVideos || []
  let existingMeta = gGlobal.__connectlnGlobalMeta || null
  let mongoConnected = false

  if (
    forceSync ||
    existingVideos.length === 0 ||
    !gGlobal.__connectlnGlobalLoadedAtMs ||
    now - gGlobal.__connectlnGlobalLoadedAtMs > MEMORY_TTL_MS
  ) {
    const loaded = await readGlobalArchiveFromMongo()
    existingVideos = dedupeGlobalVideos([...loaded.videos, ...existingVideos])
    existingMeta = loaded.meta || existingMeta
    mongoConnected = loaded.mongoConnected
    gGlobal.__connectlnGlobalVideos = existingVideos
    gGlobal.__connectlnGlobalMeta = existingMeta
    gGlobal.__connectlnGlobalLoadedAtMs = now
  }

  const lastSyncMs = existingMeta?.lastSyncIso ? Date.parse(existingMeta.lastSyncIso) : 0
  const isStale = !lastSyncMs || Number.isNaN(lastSyncMs) || now - lastSyncMs >= SYNC_CADENCE_MS
  // Never block normal GET requests when MongoDB already holds a populated catalog — instead serve cached immediately
  // and kick off a single-flight background refresh every 15 minutes so fresh videos continuously flow in!
  const shouldPullNow = forceSync || existingVideos.length < 15

  if (!shouldPullNow) {
    if (isStale && !gGlobal.__connectlnGlobalSyncInFlight) {
      gGlobal.__connectlnGlobalSyncInFlight = getOrPullGlobalProfessionVideos({
        forceSync: true,
        triggeredBy: `auto-15m-swr:${triggeredBy}`,
      })
        .catch(() => {})
        .finally(() => {
          gGlobal.__connectlnGlobalSyncInFlight = null
        })
    }
    const cleanExisting = interleaveNonYouTubeFirst(
      existingVideos.filter((v) => isAllowedGlobalVideoEmbed(v))
    )
    const breakdowns = computeBreakdowns(cleanExisting)
    const safeMeta: GlobalVideoSyncMeta = existingMeta
      ? {
          ...existingMeta,
          totalVideos: cleanExisting.length,
          ...breakdowns,
        }
      : {
          lastSyncIso: new Date(now).toISOString(),
          nextSyncIso: new Date(now + SYNC_CADENCE_MS).toISOString(),
          totalVideos: cleanExisting.length,
          lastAddedCount: 0,
          triggeredBy,
          ...breakdowns,
        }
    return {
      videos: cleanExisting,
      addedVideos: [],
      meta: safeMeta,
      mongoConnected,
    }
  }

  // Pick languages to pull: rotate across every 15-minute slot so each continuous wave covers fresh regions & enclaves!
  const allLangCodes = GLOBAL_MAJOR_LANGUAGES.map((l) => l.code)
  const waveOffset = Math.floor(now / (15 * 60 * 1000)) % allLangCodes.length
  const rotatedLangs = [
    ...allLangCodes.slice(waveOffset),
    ...allLangCodes.slice(0, waveOffset),
  ]
  const targetLanguages =
    options?.languages && options.languages.length > 0
      ? options.languages
      : Array.from(
          new Set(["en", "es", "fr", "pt", "de", "ar", "hi", "zh", "ja", "ko", ...rotatedLangs.slice(0, 6)])
        )

  const allEnclaveIds = Object.keys(ENCLAVE_META)
  const enclaveOffset = Math.floor(now / (15 * 60 * 1000)) % allEnclaveIds.length
  const targetEnclaves =
    options?.enclaves && options.enclaves.length > 0
      ? options.enclaves
      : Array.from(
          new Set([
            "trades_construction",
            "healthcare_medicine",
            "tech_software",
            "automotive_mechanics",
            "energy_utilities_environment",
            allEnclaveIds[enclaveOffset],
            allEnclaveIds[(enclaveOffset + 4) % allEnclaveIds.length],
            allEnclaveIds[(enclaveOffset + 9) % allEnclaveIds.length],
          ])
        )

  const allowedSources = new Set<GlobalVideoSourceProvider>(
    options?.sources && options.sources.length > 0
      ? options.sources.filter((s) => s !== "dailymotion")
      : ["cern", "ccc_media", "ted", "vibeloop", "nasa", "peertube", "archive_org", "wikimedia", "vimeo", "youtube"]
  )

  const pulledBatches = await Promise.allSettled([
    allowedSources.has("cern")
      ? pullCernOpenVideosGlobal({
          enclaves: options?.enclaves,
          maxTotal: 42,
        })
      : Promise.resolve([]),
    allowedSources.has("ccc_media")
      ? pullCccMediaEngineeringGlobal({
          enclaves: options?.enclaves,
          maxTotal: 36,
        })
      : Promise.resolve([]),
    allowedSources.has("ted")
      ? pullTedTalksGlobal({
          enclaves: options?.enclaves,
          maxTotal: 22,
        })
      : Promise.resolve([]),
    allowedSources.has("vibeloop")
      ? pullVibeLoopCreatorVideosGlobal({
          enclaves: options?.enclaves,
          maxTotal: 45,
        })
      : Promise.resolve([]),
    allowedSources.has("peertube")
      ? pullDirectPeerTubeNodesGlobal({
          enclaves: options?.enclaves,
          maxTotal: 110,
        })
      : Promise.resolve([]),
    allowedSources.has("peertube")
      ? pullPeerTubeFederatedGlobal({
          languages: targetLanguages.slice(0, 8),
          enclaves: targetEnclaves.slice(0, 4),
          maxPerQuery: 4,
        })
      : Promise.resolve([]),
    allowedSources.has("nasa")
      ? pullNasaPublicVideos({ enclaves: options?.enclaves, maxTotal: 75 })
      : Promise.resolve([]),
    allowedSources.has("archive_org")
      ? pullInternetArchiveGlobal({ languages: options?.languages, enclaves: options?.enclaves, maxTotal: 45 })
      : Promise.resolve([]),
    allowedSources.has("wikimedia")
      ? pullWikimediaCommonsVideos({ enclaves: options?.enclaves, maxTotal: 36 })
      : Promise.resolve([]),
    allowedSources.has("vimeo") ? pullVimeoGlobal(6) : Promise.resolve([]),
    allowedSources.has("youtube")
      ? pullGlobalMultilingualYouTubeRss({ languages: options?.languages, maxPerChannel: 1 })
      : Promise.resolve([]),
  ])

  const fetched = dedupeGlobalVideos(
    pulledBatches.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
  )

  const existingIds = new Set(existingVideos.map((v) => v.id))
  const addedVideos = fetched.filter((v) => !existingIds.has(v.id))
  const mergedRaw = dedupeGlobalVideos([...addedVideos, ...existingVideos]).filter((v) =>
    isAllowedGlobalVideoEmbed(v)
  )
  // Always surface verified Non-YouTube open-web videos interleaved (NASA direct MP4, PeerTube craft/tech, Archive.org, Wikimedia, Vimeo) first!
  const allVideos = interleaveNonYouTubeFirst(mergedRaw)

  const breakdowns = computeBreakdowns(allVideos)
  const updatedMeta: GlobalVideoSyncMeta = {
    lastSyncIso: new Date(now).toISOString(),
    nextSyncIso: new Date(now + SYNC_CADENCE_MS).toISOString(),
    totalVideos: allVideos.length,
    lastAddedCount: addedVideos.length,
    triggeredBy,
    ...breakdowns,
  }

  gGlobal.__connectlnGlobalVideos = allVideos
  gGlobal.__connectlnGlobalMeta = updatedMeta
  gGlobal.__connectlnGlobalLoadedAtMs = now

  await saveGlobalArchiveToMongo(addedVideos, updatedMeta)

  return {
    videos: allVideos,
    addedVideos,
    meta: updatedMeta,
    mongoConnected,
  }
}

const PROFESSION_QUERY_STOPWORDS = new Set([
  "master",
  "senior",
  "junior",
  "lead",
  "specialist",
  "technician",
  "contractor",
  "professional",
  "director",
  "manager",
  "operator",
  "engineer",
  "worker",
  "assistant",
  "certified",
  "licensed",
  "commercial",
  "residential",
  "general",
  "and",
  "for",
  "the",
  "with",
  "service",
  "services",
  "systems",
  "leader",
  "founder",
])

const gProfCache = globalThis as unknown as {
  __connectlnExactProfCache?: Map<string, { fetchedAtMs: number; videos: GlobalProfessionVideo[] }>
}

const EXACT_PROFESSION_NOISE_RE =
  /\b(ferret|pool party|billiards|snooker|8[- ]?ball|donbas|gaza|israel|hamas|airstrike|missile|fishing boats|war crime|microsoft access 2007|access 2007|funny|cute|pet|dog|cat|prank|music video|carpenter\s+ants?|odorous\s+house\s+ants?|ant\s+infestation|cockroach|bed\s*bugs?|mosquito|john\s+carpenter|sabrina\s+carpenter|karen\s+carpenter|halloween|child'?s\s+play|blu[- ]?ray|yify|x264|x\.264|fire\s+remix|remix|soundtrack|horror\s+movie|the\s+fog\s+1980|tromcast|over[- ]?tourism|the\s+fugitive|tv\s+series|sitcom|episode\s+\d+)\b/i

const ENCLAVE_EXACT_SEARCH_FALLBACKS: Record<string, string[]> = {
  healthcare_medicine: ["clinical medicine anatomy", "medical surgery hospital nursing"],
  trades_construction: ["carpentry woodworking electrical", "plumbing construction framing"],
  automotive_mechanics: ["automotive engine repair", "car mechanic diagnostic"],
  tech_software: ["software engineering programming", "web development linux coding"],
  tech_cybersecurity: ["cybersecurity network security", "encryption vulnerability defense"],
  finance_accounting: ["financial accounting economics", "corporate finance investing"],
  law_gov_defense: ["constitutional law legal", "public policy governance"],
  science_laboratory_research: ["physics chemistry laboratory", "scientific research experiment"],
  energy_utilities_environment: ["solar energy power grid", "renewable electrical engineering"],
  agriculture_natural_resources: ["agriculture agronomy farming", "soil crop irrigation"],
  manufacturing_industrial: ["cnc machining welding", "industrial robotics manufacturing"],
  culinary_hospitality_events: ["culinary chef cooking technique", "kitchen pastry hospitality"],
  creative_media_arts: ["architecture industrial design", "3d animation cinema production"],
}

function extractCoreProfessionKeywords(rawTitle: string, enclaveId?: string): {
  cleanTitle: string
  coreTokens: string[]
  searchQueries: string[]
} {
  const cleanTitle = String(rawTitle || "")
    .replace(/^#?\d+\s+/i, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[/|&·–—,-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  // Dedicated high-precision query mapping for Veterans & Military Transition so it never matches geopolitical war news
  if (
    enclaveId === "veterans_military" ||
    /\b(veteran|skillbridge|sdvosb|vetfran|military to civilian)\b/i.test(cleanTitle)
  ) {
    return {
      cleanTitle,
      coreTokens: ["veteran", "veterans", "vets", "military"],
      searchQueries: [
        "military veterans career transition jobs",
        "veterans hiring employers skillbridge",
      ],
    }
  }

  const allWords = cleanTitle
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ""))
    .filter((w) => w.length >= 3)

  const coreTokens = allWords.filter((w) => !PROFESSION_QUERY_STOPWORDS.has(w))
  const effectiveTokens = coreTokens.length > 0 ? coreTokens : allWords.slice(0, 2)

  const shortTopic = effectiveTokens.slice(0, 3).join(" ")
  const queries = Array.from(
    new Set(
      [
        shortTopic ? `${shortTopic} how to` : cleanTitle,
        shortTopic ? `${shortTopic} maintenance tutorial` : `${cleanTitle} tutorial`,
      ].filter((q) => q.trim().length >= 3)
    )
  ).slice(0, 2)

  return { cleanTitle, coreTokens: effectiveTokens, searchQueries: queries }
}

/**
 * Pulls live, verified, embeddable videos specifically matching the user's exact selected profession
 * (e.g. "Pool Cleaning Technician", "Veterans & SkillBridge", "Locksmith", "Master Carpenter")
 * so the Logged-In Profession Feed ALWAYS displays videos truly relevant to that profession.
 */
export async function pullVideosForExactProfession(params: {
  professionTitle: string
  professionId?: string
  enclaveId?: string
  language?: string
}): Promise<GlobalProfessionVideo[]> {
  const { cleanTitle, coreTokens, searchQueries } = extractCoreProfessionKeywords(
    params.professionTitle,
    params.enclaveId
  )
  if (!cleanTitle || coreTokens.length === 0) return []

  const langMeta = resolveLangMeta(params.language || "en")
  const enclaveId = params.enclaveId || classifyEnclaveFromText(cleanTitle, "trades_construction")
  const professionId = params.professionId || cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_")
  const cacheKey = `${professionId}::${langMeta.code}`

  if (!gProfCache.__connectlnExactProfCache) {
    gProfCache.__connectlnExactProfCache = new Map()
  }
  const cached = gProfCache.__connectlnExactProfCache.get(cacheKey)
  if (cached && Date.now() - cached.fetchedAtMs < 30 * 60 * 1000 && cached.videos.length > 0) {
    return cached.videos
  }

  const primaryAnchor = coreTokens[0]
  const secondaryAnchor = coreTokens[1]
  const enclaveFallbackQueries = ENCLAVE_EXACT_SEARCH_FALLBACKS[enclaveId] || []
  const matchesExactProfession = (title: string, desc?: string): boolean => {
    const titleLow = String(title || "").toLowerCase()
    const hay = `${titleLow} ${String(desc || "").toLowerCase()}`
    if (EXACT_PROFESSION_NOISE_RE.test(hay)) return false
    if (enclaveId === "veterans_military") {
      return /\b(veteran|veterans|vets|skillbridge|sdvosb|service member|military family|best for vets|operation homefront)\b/i.test(
        titleLow
      )
    }
    if (enclaveId === "healthcare_medicine") {
      return /\b(medicine|medical|doctor|physician|clinical|surgery|surgical|hospital|nurse|nursing|anatomy|patient|cardiology|cancer|cell|heart|brain|biomedical|diagnostic|health|therapy|vaccine|pharmacology|organ|icu|dental)\b/i.test(
        titleLow
      )
    }
    if (primaryAnchor && secondaryAnchor) {
      // Require primary in title or strong domain relevance so unrelated podcasts/movies never slip through
      const hasPrimary = titleLow.includes(primaryAnchor) || hay.includes(primaryAnchor)
      const hasSecondary =
        titleLow.includes(secondaryAnchor.slice(0, 5)) ||
        /\b(repair|install|maint|service|clean|inspect|tutorial|how to|guide|fix|work|job|trade|training|workshop|clinical|engineering|course)\b/i.test(
          titleLow
        )
      return hasPrimary && hasSecondary
    }
    if (primaryAnchor && titleLow.includes(primaryAnchor)) return true
    return false
  }

  const ptQueryList = Array.from(
    new Set([coreTokens.slice(0, 2).join(" "), ...searchQueries, ...enclaveFallbackQueries])
  )
    .filter((q) => q.trim().length >= 3)
    .slice(0, 3)

  const [ptResults, wikiResults, archiveResults] = await Promise.allSettled([
    Promise.allSettled(
      ptQueryList.map(async (q) => {
        const url = `https://sepiasearch.org/api/v1/search/videos?search=${encodeURIComponent(q)}&languageOneOf=${encodeURIComponent(langMeta.code)}&nsfw=false&sort=-views&count=16`
        const res = await fetch(url, {
          headers: { "User-Agent": "ConnectLnExactProfessionSync/1.0 (https://conectln.com)" },
          signal: AbortSignal.timeout(4200),
          cache: "no-store",
        })
        if (!res.ok) return [] as GlobalProfessionVideo[]
        const json: any = await res.json().catch(() => null)
        const list: any[] = Array.isArray(json?.data) ? json.data : []
        const out: GlobalProfessionVideo[] = []

        for (const v of list) {
          if (out.length >= 5) break
          const uuid = String(v?.shortUUID || v?.uuid || "").trim()
          const title = decodeXmlEntities(String(v?.name || "")).slice(0, 130)
          const descClean = decodeXmlEntities(String(v?.description || "")).slice(0, 260)
          const dur = Number(v?.duration || 0)
          const host = String(v?.account?.host || v?.channel?.host || "").trim().toLowerCase()
          const embedUrl = String(v?.embedUrl || (host && uuid ? `https://${host}/videos/embed/${uuid}` : "")).trim()
          const watchUrl = String(v?.url || (host && uuid ? `https://${host}/w/${uuid}` : "")).trim()
          const thumbUrl = String(v?.thumbnailUrl || v?.previewUrl || "").trim()
          const creator = String(v?.channel?.displayName || v?.account?.displayName || "PeerTube Specialist").trim()
          if (!uuid || !title || !embedUrl.startsWith("https://") || !thumbUrl || dur < 30) continue
          if (!isCleanGlobalVideoTitle(title, creator)) continue
          let embedHost = host
          try {
            embedHost = new URL(embedUrl).hostname.toLowerCase()
          } catch {
            continue
          }
          if (!VERIFIED_PEERTUBE_EMBED_HOSTS.has(embedHost) && !embedHost.endsWith(".peertube.tv")) continue
          if (!matchesExactProfession(title, descClean)) continue

          out.push({
            id: `gvid_prof_${professionId.slice(0, 18)}_pt_${uuid}`,
            sourceProvider: "peertube",
            sourceLabel: `PeerTube · ${cleanTitle}`,
            externalId: `${host}:${uuid}`,
            title,
            description: descClean || `${cleanTitle} open demonstration by ${creator}.`,
            creatorName: creator,
            creatorHeadline: `${cleanTitle} · ${host}`,
            creatorDomain: host,
            enclaveId,
            professionId,
            categoryLabel: cleanTitle,
            sourceLanguage: langMeta.code,
            sourceLanguageLabel: langMeta.label,
            countryOrRegion: langMeta.region,
            embedUrl,
            sourceVideoUrl: watchUrl || embedUrl,
            thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
            duration: formatSecondsDuration(dur),
            licenseLabel: String(v?.licence?.label || GLOBAL_VIDEO_SOURCE_META.peertube.licenseDefault),
            publishedAtIso: String(v?.publishedAt || v?.createdAt || new Date().toISOString()),
            syncedAtMs: Date.now(),
            viewsCount: Math.max(150, Number(v?.views || 410)),
            hashtags: buildHashtags(enclaveId, "peertube", langMeta.code),
          })
        }
        return out
      })
    ),
    (async () => {
      // Wikimedia Commons open educational HTML5 videos (especially strong for medicine, anatomy, surgery, engineering & science!)
      const wikiQuery =
        enclaveId === "healthcare_medicine"
          ? `${primaryAnchor || "medical"} medicine anatomy filetype:video`
          : `${coreTokens.slice(0, 2).join(" ")} filetype:video`
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
        wikiQuery
      )}&gsrlimit=8&prop=imageinfo&iiprop=url|mime|extmetadata|thumburl|size&iiurlwidth=640&format=json`
      const res = await fetch(url, {
        headers: { "User-Agent": "ConnectLnExactProfessionSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const pages: any[] = Object.values(json?.query?.pages || {})
      const out: GlobalProfessionVideo[] = []
      for (const p of pages) {
        if (out.length >= 4) break
        const ii = Array.isArray(p?.imageinfo) ? p.imageinfo[0] : null
        const fileUrl = String(ii?.url || "").trim()
        const mime = String(ii?.mime || "").toLowerCase()
        const thumbUrl = String(ii?.thumburl || "").trim()
        if (!fileUrl || !thumbUrl) continue
        if (!mime.includes("video/webm") && !mime.includes("video/mp4") && !/\.(webm|mp4)$/i.test(fileUrl)) continue
        const rawName = String(p?.title || "").replace(/^File:/i, "").replace(/\.(webm|mp4|ogv)$/i, "").replace(/_/g, " ").trim()
        const cleanName = decodeXmlEntities(rawName).slice(0, 125)
        const descRaw = String(ii?.extmetadata?.ImageDescription?.value || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
        if (!cleanName || !isCleanGlobalVideoTitle(cleanName, "Wikimedia Commons")) continue
        if (!matchesExactProfession(cleanName, descRaw)) continue
        const pageId = String(p?.pageid || cleanName.slice(0, 20))
        out.push({
          id: `gvid_prof_${professionId.slice(0, 18)}_wm_${pageId}`,
          sourceProvider: "wikimedia",
          sourceLabel: `Wikimedia · ${cleanTitle}`,
          externalId: pageId,
          title: cleanName,
          description: descRaw.slice(0, 240) || `${cleanTitle} open educational video from Wikimedia Commons.`,
          creatorName: "Wikimedia Commons Open Media",
          creatorHeadline: `${cleanTitle} · Open Educational Video`,
          creatorDomain: "commons.wikimedia.org",
          enclaveId,
          professionId,
          categoryLabel: cleanTitle,
          sourceLanguage: langMeta.code,
          sourceLanguageLabel: langMeta.label,
          countryOrRegion: "Global",
          directVideoUrl: fileUrl.replace(/^http:\/\//i, "https://"),
          sourceVideoUrl: `https://commons.wikimedia.org/wiki/${encodeURIComponent(String(p?.title || ""))}`,
          thumbnailUrl: thumbUrl.replace(/^http:\/\//i, "https://"),
          duration: "2:30",
          licenseLabel: GLOBAL_VIDEO_SOURCE_META.wikimedia.licenseDefault,
          publishedAtIso: new Date().toISOString(),
          syncedAtMs: Date.now(),
          viewsCount: 640,
          hashtags: buildHashtags(enclaveId, "wikimedia", langMeta.code),
        })
      }
      return out
    })(),
    (async () => {
      const qTerm =
        enclaveId === "healthcare_medicine"
          ? `${primaryAnchor || "medicine"} OR medical OR clinical`
          : coreTokens.slice(0, 2).join(" ")
      if (!qTerm) return [] as GlobalProfessionVideo[]
      const archQuery = `(${qTerm}) AND (tutorial OR training OR workshop OR construction OR engineering OR guide OR lesson OR craft OR repair OR medical OR clinical OR anatomy) AND mediatype:(movies) AND format:(MPEG4 OR h.264)`
      const searchUrl = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(archQuery)}&fl[]=identifier&fl[]=title&fl[]=description&fl[]=creator&fl[]=downloads&sort[]=downloads+desc&rows=8&output=json`
      const res = await fetch(searchUrl, {
        headers: { "User-Agent": "ConnectLnExactProfessionSync/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      })
      if (!res.ok) return [] as GlobalProfessionVideo[]
      const json: any = await res.json().catch(() => null)
      const docs: any[] = Array.isArray(json?.response?.docs) ? json.response.docs : []
      const out: GlobalProfessionVideo[] = []

      for (const doc of docs) {
        if (out.length >= 3) break
        const identifier = String(doc?.identifier || "").trim()
        const rawTitle = Array.isArray(doc?.title) ? doc.title[0] : doc?.title
        const title = decodeXmlEntities(String(rawTitle || "")).slice(0, 125)
        const rawDesc = Array.isArray(doc?.description) ? doc.description[0] : doc?.description
        const descClean = decodeXmlEntities(String(rawDesc || "")).slice(0, 260)
        const rawCreator = Array.isArray(doc?.creator) ? doc.creator[0] : doc?.creator
        const creator = String(rawCreator || "Internet Archive").trim()
        if (!identifier || !title || !isCleanGlobalVideoTitle(title, creator)) continue
        if (!matchesExactProfession(title, descClean)) continue

        // Resolve direct playable MP4 file from archive.org metadata
        try {
          const metaRes = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}/files`, {
            signal: AbortSignal.timeout(3000),
            cache: "no-store",
          })
          if (!metaRes.ok) continue
          const metaJson: any = await metaRes.json().catch(() => null)
          const files: any[] = Array.isArray(metaJson?.result) ? metaJson.result : []
          const mp4 = files.find(
            (f) =>
              typeof f?.name === "string" &&
              /\.mp4$/i.test(f.name) &&
              !String(f.name).includes("_512kb") &&
              Number(f?.size || 0) > 150_000
          ) || files.find((f) => typeof f?.name === "string" && /\.mp4$/i.test(f.name))
          if (!mp4?.name) continue
          const directVideoUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(mp4.name)}`
          out.push({
            id: `gvid_prof_${professionId.slice(0, 18)}_ia_${identifier.slice(0, 26)}`,
            sourceProvider: "archive_org",
            sourceLabel: `Archive.org · ${cleanTitle}`,
            externalId: identifier,
            title,
            description: descClean || `${cleanTitle} open instructional video from Internet Archive.`,
            creatorName: creator,
            creatorHeadline: `${cleanTitle} · Open Instructional Archive`,
            creatorDomain: "archive.org",
            enclaveId,
            professionId,
            categoryLabel: cleanTitle,
            sourceLanguage: langMeta.code,
            sourceLanguageLabel: langMeta.label,
            countryOrRegion: langMeta.region,
            directVideoUrl,
            embedUrl: `https://archive.org/embed/${encodeURIComponent(identifier)}`,
            sourceVideoUrl: `https://archive.org/details/${encodeURIComponent(identifier)}`,
            thumbnailUrl: `https://archive.org/services/img/${encodeURIComponent(identifier)}`,
            duration: formatSecondsDuration(Number(mp4?.length || 240)),
            licenseLabel: GLOBAL_VIDEO_SOURCE_META.archive_org.licenseDefault,
            publishedAtIso: new Date().toISOString(),
            syncedAtMs: Date.now(),
            viewsCount: Math.max(200, Number(doc?.downloads || 500)),
            hashtags: buildHashtags(enclaveId, "archive_org", langMeta.code),
          })
        } catch {
          continue
        }
      }
      return out
    })(),
  ])

  const ptFlat =
    ptResults.status === "fulfilled"
      ? ptResults.value.flatMap((r) => (r.status === "fulfilled" ? r.value : []))
      : []
  const wikiFlat = wikiResults.status === "fulfilled" ? wikiResults.value : []
  const archFlat = archiveResults.status === "fulfilled" ? archiveResults.value : []

  const deduped = dedupeGlobalVideos([...ptFlat, ...wikiFlat, ...archFlat]).slice(0, 10)
  if (deduped.length > 0) {
    gProfCache.__connectlnExactProfCache.set(cacheKey, {
      fetchedAtMs: Date.now(),
      videos: deduped,
    })
  }
  return deduped
}

/**
 * Converts a GlobalProfessionVideo into a full ConnectLn Feed Post that renders seamlessly
 * inside ConnectLnStudioPlayer with our cinema frame, top-right ConnectLn logo, and Noctis translation.
 */
export function buildFeedPostFromGlobalVideo(video: GlobalProfessionVideo, idx = 0): Post {
  const encMeta = ENCLAVE_META[video.enclaveId] || ENCLAVE_META.trades_construction
  const provMeta = GLOBAL_VIDEO_SOURCE_META[video.sourceProvider] || GLOBAL_VIDEO_SOURCE_META.dailymotion

  return {
    id: `global_vid_post_${video.id}`,
    isUserCreated: false,
    feedCategory: "for_you",
    feedSubCategory: video.categoryLabel,
    professionId: video.professionId,
    professionEnclave: video.enclaveId,
    isProfessionTiered: true,
    contentProvenance:
      video.sourceProvider === "vibeloop"
        ? "original_creator"
        : video.sourceProvider === "youtube"
        ? "authorized_rss"
        : "public_api",
    sourceLabel: `${provMeta.icon} ${provMeta.shortLabel} · ${video.sourceLanguageLabel}`,
    author: {
      id: `global_creator_${video.sourceProvider}_${idx}`,
      name: video.creatorName,
      headline: video.creatorHeadline,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
        video.creatorName
      )}&backgroundColor=${encMeta.colorHex}`,
      connectionDegree: "2nd",
    },
    timestamp: `${Math.max(1, (idx % 11) + 1)}h ago`,
    visibility: "Public",
    postType: "standard",
    content: `${provMeta.icon} ${video.title}\n\n${video.description}`,
    hashtags: video.hashtags,
    media: {
      type: "video",
      url: video.directVideoUrl || video.embedUrl || video.sourceVideoUrl,
      youtubeId: video.youtubeId,
      sourceProvider: video.sourceProvider,
      embedUrl: video.embedUrl,
      directVideoUrl: video.directVideoUrl,
      sourceVideoUrl: video.sourceVideoUrl,
      licenseLabel: video.licenseLabel,
      countryOrRegion: video.countryOrRegion,
      thumbnailUrl: video.thumbnailUrl,
      title: video.title,
      description: video.description || `${video.categoryLabel} — ${video.title}`,
      duration: video.duration,
      serialPlate: `CLN-${provMeta.shortLabel.slice(0, 4).toUpperCase()}-${video.sourceLanguage.toUpperCase()}`,
      brandName: provMeta.label,
      sourceLanguage: video.sourceLanguage,
      sourceLanguageLabel: video.sourceLanguageLabel,
      takeaways: [],
    },
    stats: {
      likesCount: 92 + ((idx * 19) % 340),
      commentsCount: 6 + ((idx * 5) % 28),
      repostsCount: 14 + ((idx * 7) % 52),
      reactionsBreakdown: {
        like: 55 + ((idx * 13) % 190),
        celebrate: 18 + ((idx * 3) % 45),
        support: 10 + ((idx * 2) % 30),
        love: 6 + ((idx * 2) % 25),
        insightful: 14 + ((idx * 4) % 40),
        funny: 0,
      },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  }
}

/**
 * Converts a GlobalProfessionVideo into a HarvestedMediaItem so Media Harvester / Daily Cron
 * and Media/Pulse hubs also carry multi-source, multi-language videos cleanly.
 */
export function buildHarvestedItemFromGlobalVideo(video: GlobalProfessionVideo): HarvestedMediaItem {
  const provMeta = GLOBAL_VIDEO_SOURCE_META[video.sourceProvider] || GLOBAL_VIDEO_SOURCE_META.dailymotion
  const encMeta = ENCLAVE_META[video.enclaveId] || ENCLAVE_META.trades_construction
  const pubMs = Date.parse(video.publishedAtIso) || Date.now()
  return {
    id: video.id,
    serialNumber: `CLN-${provMeta.shortLabel.slice(0, 3).toUpperCase()}-${video.sourceLanguage.toUpperCase()}`,
    kind: "video",
    title: video.title,
    summary: video.description,
    videoUrl: video.directVideoUrl || video.embedUrl || video.sourceVideoUrl,
    youtubeId: video.youtubeId,
    sourceProvider: video.sourceProvider,
    embedUrl: video.embedUrl,
    directVideoUrl: video.directVideoUrl,
    sourceVideoUrl: video.sourceVideoUrl,
    licenseLabel: video.licenseLabel,
    sourceLanguage: video.sourceLanguage,
    sourceLanguageLabel: video.sourceLanguageLabel,
    countryOrRegion: video.countryOrRegion,
    imageUrl: video.thumbnailUrl,
    authorName: video.creatorName,
    authorRole: video.creatorHeadline,
    authorAvatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      video.creatorName
    )}&backgroundColor=${encMeta.colorHex}`,
    organization: `${video.creatorName} (${provMeta.shortLabel})`,
    enclaveId: video.enclaveId,
    category: video.categoryLabel,
    duration: video.duration,
    destinations: ["home", "media"],
    pulledAtIso: video.publishedAtIso,
    pulledAtLabel: `${provMeta.shortLabel} · ${video.sourceLanguage.toUpperCase()}`,
    minuteSlot: Math.max(1, Math.floor(pubMs / 60000)),
    sourceFeed: `${provMeta.label} (${video.sourceLanguageLabel})`,
    viewsCount: video.viewsCount,
    likesCount: Math.max(24, Math.round(video.viewsCount * 0.06)),
  }
}
